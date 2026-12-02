package org.example.bankomat_api.exception;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class XatoUshlovchi {

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> notogriMalumot(IllegalArgumentException e) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("xato", e.getMessage()));
    }
}