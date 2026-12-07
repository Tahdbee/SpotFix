package com.mobappdev.spotfix.activities;

import android.content.Intent;
import android.os.Bundle;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.textfield.TextInputEditText;
import com.google.android.material.textfield.TextInputLayout;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.data.AuthHelper;
import com.mobappdev.spotfix.data.DataCallback;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.NavHelper;
import com.mobappdev.spotfix.utils.UiUtils;
import com.mobappdev.spotfix.utils.Validator;

/** Login screen, shared by reporters and technicians. */
public class LoginActivity extends AppCompatActivity {

    private TextInputLayout tilEmail;
    private TextInputLayout tilPassword;
    private TextInputEditText etEmail;
    private TextInputEditText etPassword;
    private MaterialButton btnLogin;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));

        TextView wordmark = findViewById(R.id.tv_login_wordmark);
        wordmark.setText(UiUtils.accent(getString(R.string.app_name), getString(R.string.wordmark_accent)));
        UiUtils.setAccentTitle(findViewById(R.id.tv_auth_title), R.string.login_title, R.string.login_title_accent);

        tilEmail = findViewById(R.id.til_email);
        tilPassword = findViewById(R.id.til_password);
        etEmail = findViewById(R.id.et_email);
        etPassword = findViewById(R.id.et_password);
        btnLogin = findViewById(R.id.btn_login);

        findViewById(R.id.tab_signup).setOnClickListener(v ->
                startActivity(new Intent(this, RegisterActivity.class)));
        btnLogin.setOnClickListener(v -> attemptLogin());
    }

    private void attemptLogin() {
        String email = text(etEmail);
        String password = text(etPassword);
        tilEmail.setError(null);
        tilPassword.setError(null);

        boolean ok = true;
        if (Validator.isEmpty(email)) {
            tilEmail.setError(getString(R.string.error_required));
            ok = false;
        } else if (!Validator.isValidEmail(email)) {
            tilEmail.setError(getString(R.string.error_invalid_email));
            ok = false;
        }
        if (Validator.isEmpty(password)) {
            tilPassword.setError(getString(R.string.error_required));
            ok = false;
        }
        if (!ok) return;

        UiUtils.setLoading(btnLogin, true, R.string.btn_login);
        AuthHelper.get().login(email, password, new DataCallback<User>() {
            @Override
            public void onSuccess(User user) {
                if (isFinishing()) return;
                NavHelper.openHomeFor(LoginActivity.this, user);
            }

            @Override
            public void onError(int messageRes) {
                if (isFinishing()) return;
                UiUtils.setLoading(btnLogin, false, R.string.btn_login);
                tilPassword.setError(getString(messageRes));
                Toast.makeText(LoginActivity.this, messageRes, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private static String text(TextInputEditText field) {
        return field.getText() == null ? "" : field.getText().toString();
    }
}
