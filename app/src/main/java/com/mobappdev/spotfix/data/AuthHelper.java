package com.mobappdev.spotfix.data;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthInvalidCredentialsException;
import com.google.firebase.auth.FirebaseAuthInvalidUserException;
import com.google.firebase.auth.FirebaseAuthUserCollisionException;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.firestore.FirebaseFirestore;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.Constants;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class AuthHelper {

    private static AuthHelper instance;
    private final FirebaseAuth auth = FirebaseAuth.getInstance();
    private final FirebaseFirestore db = FirebaseFirestore.getInstance();
    private User currentUser;

    public static synchronized AuthHelper get() {
        if (instance == null) {
            instance = new AuthHelper();
        }
        return instance;
    }

    private AuthHelper() {
    }

    public User getCurrentUser() {
        return currentUser;
    }

    public void login(String email, String password, DataCallback<User> callback) {
        auth.signInWithEmailAndPassword(email.trim(), password)
                .addOnSuccessListener(result -> loadProfile(result.getUser().getUid(), callback))
                .addOnFailureListener(e -> callback.onError(
                        e instanceof FirebaseAuthInvalidCredentialsException || e instanceof FirebaseAuthInvalidUserException
                                ? R.string.error_login_failed
                                : R.string.error_generic));
    }

    public void register(String name, String email, String password, String role, DataCallback<User> callback) {
        register(name, email, password, callback);
    }

    public void register(String name, String email, String password, DataCallback<User> callback) {
        auth.createUserWithEmailAndPassword(email.trim(), password)
                .addOnSuccessListener(result -> {
                    FirebaseUser fbUser = result.getUser();
                    User user = new User(fbUser.getUid(), name.trim(),
                            email.trim().toLowerCase(Locale.ROOT), Constants.ROLE_REPORTER);

                    Map<String, Object> data = new HashMap<>();
                    data.put("name", user.getName());
                    data.put("email", user.getEmail());
                    data.put("role", user.getRole());

                    db.collection(Constants.COLLECTION_USERS).document(user.getUid()).set(data)
                            .addOnSuccessListener(v -> {
                                currentUser = user;
                                callback.onSuccess(user);
                            })
                            .addOnFailureListener(e -> {
                                fbUser.delete();
                                callback.onError(R.string.error_generic);
                            });
                })
                .addOnFailureListener(e -> callback.onError(
                        e instanceof FirebaseAuthUserCollisionException
                                ? R.string.error_email_taken
                                : R.string.error_generic));
    }

    public void logout() {
        currentUser = null;
        auth.signOut();
    }

    private void loadProfile(String uid, DataCallback<User> callback) {
        db.collection(Constants.COLLECTION_USERS).document(uid).get()
                .addOnSuccessListener(doc -> {
                    User user = doc.toObject(User.class);
                    if (user == null) {
                        auth.signOut();
                        callback.onError(R.string.error_generic);
                        return;
                    }
                    user.setUid(uid);
                    currentUser = user;
                    callback.onSuccess(user);
                })
                .addOnFailureListener(e -> {
                    auth.signOut();
                    callback.onError(R.string.error_generic);
                });
    }
}