package com.project.defectprediction.controller;

import com.project.defectprediction.dto.JwtAuthenticationResponse;
import com.project.defectprediction.dto.LoginRequest;
import com.project.defectprediction.dto.RegisterRequest;
import com.project.defectprediction.model.AuditLog;
import com.project.defectprediction.model.Role;
import com.project.defectprediction.model.User;
import com.project.defectprediction.repository.AuditLogRepository;
import com.project.defectprediction.repository.UserRepository;
import com.project.defectprediction.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtTokenProvider tokenProvider;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getUsername(),
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);
        
        User user = userRepository.findByUsername(loginRequest.getUsername()).orElseThrow();
        
        // Log authentication event
        auditLogRepository.save(AuditLog.builder()
                .username(user.getUsername())
                .action("USER_LOGIN")
                .details("User successfully logged in with role: " + user.getRole().name())
                .timestamp(LocalDateTime.now())
                .build());

        return ResponseEntity.ok(new JwtAuthenticationResponse(jwt, user.getRole().name(), user.getUsername()));
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody RegisterRequest registerRequest) {
        if (userRepository.existsByUsername(registerRequest.getUsername())) {
            return ResponseEntity.badRequest().body("Username is already taken!");
        }

        if (userRepository.existsByEmail(registerRequest.getEmail())) {
            return ResponseEntity.badRequest().body("Email Address already in use!");
        }

        Role userRole = Role.ROLE_DEVELOPER;
        if (registerRequest.getRole() != null) {
            try {
                userRole = Role.valueOf("ROLE_" + registerRequest.getRole().toUpperCase());
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body("Invalid Role. Choose from: DEVELOPER, AUDITOR, ADMIN");
            }
        }

        User user = User.builder()
                .username(registerRequest.getUsername())
                .email(registerRequest.getEmail())
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .role(userRole)
                .build();

        userRepository.save(user);

        // Log registration event
        auditLogRepository.save(AuditLog.builder()
                .username("SYSTEM")
                .action("USER_REGISTRATION")
                .details("Registered user: " + user.getUsername() + " with role: " + user.getRole().name())
                .timestamp(LocalDateTime.now())
                .build());

        return ResponseEntity.ok("User registered successfully");
    }
}
