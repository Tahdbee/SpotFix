package com.mobappdev.spotfix.activities;

import android.os.Bundle;
import android.widget.RadioGroup;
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
import com.mobappdev.spotfix.utils.Constants;
import com.mobappdev.spotfix.utils.NavHelper;
import com.mobappdev.spotfix.utils.UiUtils;
import com.mobappdev.spotfix.utils.Validator;

import java.util.Objects;

/** Sign Up screen with role selection (Reporter / Technician). */
public class RegisterActivity extends AppCompatActivity {

    private RadioGroup rgRole;
    private TextInputLayout tilName;
    private TextInputLayout tilEmail;
    private TextInputLayout tilPassword;
    private TextInputLayout tilConfirm;
    private TextInputEditText etName;
    private TextInputEditText etEmail;
    private TextInputEditText etPassword;
    private TextInputEditText etConfirm;
    private MaterialButton btnSignup;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_register);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));

        TextView wordmark = findViewById(R.id.tv_login_wordmark);
        wordmark.setText(UiUtils.accent(getString(R.string.app_name), getString(R.string.wordmark_accent)));
        UiUtils.setAccentTitle(findViewById(R.id.tv_auth_title), R.string.signup_title, R.string.signup_title_accent);

        rgRole = findViewById(R.id.rg_role);
        tilName = findViewById(R.id.til_name);
        tilEmail = findViewById(R.id.til_email);
        tilPassword = findViewById(R.id.til_password);
        tilConfirm = findViewById(R.id.til_confirm_password);
        etName = findViewById(R.id.et_name);
        etEmail = findViewById(R.id.et_email);
        etPassword = findViewById(R.id.et_password);
        etConfirm = findViewById(R.id.et_confirm_password);
        btnSignup = findViewById(R.id.btn_signup);

        // "Log In" tab goes back to the login screen underneath
        findViewById(R.id.tab_login).setOnClickListener(v -> finish());
        btnSignup.setOnClickListener(v -> attemptRegister());
    }

    private void attemptRegister() {
        String name = text(etName);
        String email = text(etEmail);
        String password = text(etPassword);
        String confirm = text(etConfirm);
        tilName.setError(null);
        tilEmail.setError(null);
        tilPassword.setError(null);
        tilConfirm.setError(null);

        boolean ok = true;
        if (Validator.isEmpty(name)) {
            tilName.setError(getString(R.string.error_required));
            ok = false;
        }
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
        } else if (!Validator.isValidPassword(password)) {
            tilPassword.setError(getString(R.string.error_password_short));
            ok = false;
        }
        if (Validator.isEmpty(confirm)) {
            tilConfirm.setError(getString(R.string.error_required));
            ok = false;
        } else if (!Objects.equals(confirm, password)) {
            tilConfirm.setError(getString(R.string.error_password_mismatch));
            ok = false;
        }
        if (!ok) return;

        int selectedRoleId = rgRole.getCheckedRadioButtonId();
        String role = (selectedRoleId == R.id.rb_role_technician)
                ? Constants.ROLE_TECHNICIAN
                : Constants.ROLE_REPORTER;

        UiUtils.setLoading(btnSignup, true, R.string.btn_signup);
        AuthHelper.get().register(name, email, password, role, new DataCallback<User>() {
            @Override
            public void onSuccess(User user) {
                if (isFinishing()) return;
                NavHelper.openHomeFor(RegisterActivity.this, user);
            }

            @Override
            public void onError(int messageRes) {
                if (isFinishing()) return;
                UiUtils.setLoading(btnSignup, false, R.string.btn_signup);
                if (messageRes == R.string.error_email_taken) {
                    tilEmail.setError(getString(messageRes));
                }
                Toast.makeText(RegisterActivity.this, messageRes, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private static String text(TextInputEditText field) {
        return field.getText() == null ? "" : field.getText().toString();
    }
}
