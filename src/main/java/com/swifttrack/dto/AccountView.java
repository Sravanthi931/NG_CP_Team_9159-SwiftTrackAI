package com.swifttrack.dto;

import com.swifttrack.entity.User;

public record AccountView(Long id, String name, String email, User.Role role) {
    public static AccountView from(User user) {
        return new AccountView(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}
