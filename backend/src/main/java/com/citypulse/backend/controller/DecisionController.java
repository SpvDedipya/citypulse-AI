package com.citypulse.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/decision")
public class DecisionController {

    private final RestTemplate restTemplate = new RestTemplate();
    private static final String ML_SERVICE_URL = "http://localhost:8000/ml/decision";

    @GetMapping("/intelligence")
    public ResponseEntity<?> getDecisionIntelligence() {
        try {
            // Attempt to fetch from FastAPI ML service
            String url = ML_SERVICE_URL + "/intelligence";
            Object response = restTemplate.getForObject(url, Object.class);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            // Fallback: Read directly from generated static JSON files in the workspace
            try {
                System.out.println("FastAPI service unreachable. Loading fallback static files from workspace...");
                
                String baseDir = System.getProperty("user.dir");
                // Check if running from backend subdirectory or project root
                String projectRoot = baseDir.contains("backend") ? new File(baseDir).getParent() : baseDir;
                
                String eventsPath = Paths.get(projectRoot, "frontend", "src", "data", "generatedEvents.json").toString();
                String intelPath = Paths.get(projectRoot, "frontend", "src", "data", "cityIntelligence.json").toString();
                
                File eventsFile = new File(eventsPath);
                File intelFile = new File(intelPath);
                
                if (eventsFile.exists() && intelFile.exists()) {
                    String eventsJson = new String(Files.readAllBytes(eventsFile.toPath()));
                    String intelJson = new String(Files.readAllBytes(intelFile.toPath()));
                    
                    // Parse strings manually or return as raw JSON structures using a Jackson converter
                    // In Spring, returning raw String with content-type JSON is easiest:
                    org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
                    headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
                    
                    // Construct consolidated structure
                    String consolidated = String.format(
                        "{\"predicted_events\":%s, \"risk_zones\":%s, \"simulation_results\":%s, \"recommended_actions\":[], \"explanation_layer\":%s}",
                        eventsJson,
                        extractKey(intelJson, "riskZones"),
                        extractKey(intelJson, "simulationResults"),
                        extractKey(intelJson, "explanationLayer")
                    );
                    
                    return new ResponseEntity<>(consolidated, headers, HttpStatus.OK);
                } else {
                    return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                        .body("Decision service offline and fallback data files missing.");
                }
            } catch (Exception fileError) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to retrieve decision intelligence: " + e.getMessage());
            }
        }
    }

    @PostMapping("/simulate")
    public ResponseEntity<?> runSimulation(@RequestBody Map<String, Object> request) {
        try {
            String url = ML_SERVICE_URL + "/simulate";
            Object response = restTemplate.postForObject(url, request, Object.class);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body("Simulation Engine is currently offline or unreachable: " + e.getMessage());
        }
    }

    private String extractKey(String json, String key) {
        // A simple, dependency-free JSON extractor for fallback mode
        int index = json.indexOf("\"" + key + "\"");
        if (index == -1) return "[]";
        
        int startToken = json.indexOf(":", index) + 1;
        // Find matching bracket [ or {
        int bracketStart = -1;
        char openBracket = ' ';
        char closeBracket = ' ';
        
        for (int i = startToken; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == '[' || c == '{') {
                bracketStart = i;
                openBracket = c;
                closeBracket = (c == '[') ? ']' : '}';
                break;
            }
        }
        
        if (bracketStart == -1) return "[]";
        
        int count = 1;
        int bracketEnd = -1;
        for (int i = bracketStart + 1; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == openBracket) count++;
            else if (c == closeBracket) count--;
            
            if (count == 0) {
                bracketEnd = i;
                break;
            }
        }
        
        if (bracketEnd == -1) return "[]";
        return json.substring(bracketStart, bracketEnd + 1);
    }
}
