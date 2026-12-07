package com.mobappdev.spotfix;

import android.os.Bundle;

import androidx.appcompat.app.AppCompatActivity;

import com.mobappdev.spotfix.data.AuthHelper;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.NavHelper;

public class MainActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        User user = AuthHelper.get().getCurrentUser();
        if (user == null) {
            NavHelper.openLogin(this);
        } else {
            NavHelper.openHomeFor(this, user);
        }
    }
}
