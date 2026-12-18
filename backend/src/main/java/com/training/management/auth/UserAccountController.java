package com.training.management.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
@PreAuthorize("hasRole('TRAINING_ADMIN')")
public class UserAccountController {

    private final UserAccountModule userAccountModule;

    public UserAccountController(UserAccountModule userAccountModule) {
        this.userAccountModule = userAccountModule;
    }

    @GetMapping
    public List<UserAccountResponse> listUsers(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String search
    ) {
        return userAccountModule.listUsers(new UserListFilter(role, active, search));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserAccountResponse createUser(@Valid @RequestBody CreateUserRequest request) {
        return userAccountModule.createUser(request);
    }

    @PutMapping("/{id}")
    public UserAccountResponse updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return userAccountModule.updateUser(id, request, currentUser);
    }
}
