package com.mobappdev.spotfix.activities;

import android.os.Bundle;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.data.AuthHelper;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.NavHelper;
import com.mobappdev.spotfix.utils.UiUtils;

/** "User Profile": avatar, name, role, info card, Log Out. */
public class ProfileActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        User user = AuthHelper.get().getCurrentUser();
        if (user == null) {
            NavHelper.openLogin(this);
            return;
        }
        setContentView(R.layout.activity_profile);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));
        UiUtils.bindHeader(this, user);
        NavHelper.setupReporterNav(this, findViewById(R.id.bottom_nav), R.id.nav_profile, true);
        UiUtils.setAccentTitle(findViewById(R.id.tv_screen_title), R.string.profile_title, R.string.profile_title_accent);

        ((TextView) findViewById(R.id.tv_profile_initials)).setText(UiUtils.initials(user.getName()));
        ((TextView) findViewById(R.id.tv_profile_name)).setText(user.getName());
        ((TextView) findViewById(R.id.tv_profile_role)).setText(UiUtils.roleLabel(this, user.getRole()));
        UiUtils.bindInfoRow(findViewById(R.id.row_name), R.string.label_name, user.getName());
        UiUtils.bindInfoRow(findViewById(R.id.row_email), R.string.label_email, user.getEmail());

        findViewById(R.id.btn_logout).setOnClickListener(v -> {
            AuthHelper.get().logout();
            NavHelper.openLogin(this);
        });
    }
}
