package com.mobappdev.spotfix.models;

import com.mobappdev.spotfix.utils.Constants;

/**
 * A user, matching the Firestore "users" collection (document ID = Firebase Auth UID).
 * Passwords are never stored here: Firebase Auth handles them.
 */
public class User {

    private String uid;
    private String name;
    private String email;
    private String role;

    /** Empty constructor needed by Firestore. */
    public User() {
    }

    public User(String uid, String name, String email, String role) {
        this.uid = uid;
        this.name = name;
        this.email = email;
        this.role = role;
    }

    public boolean isTechnician() {
        return Constants.ROLE_TECHNICIAN.equals(role);
    }

    public String getUid() { return uid; }
    public void setUid(String uid) { this.uid = uid; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
}
