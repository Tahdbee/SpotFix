package com.mobappdev.spotfix.utils;

import android.app.Activity;
import android.content.Intent;
import android.view.MenuItem;

import androidx.annotation.IdRes;

import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.activities.LoginActivity;
import com.mobappdev.spotfix.activities.MyReportsActivity;
import com.mobappdev.spotfix.activities.NewReportActivity;
import com.mobappdev.spotfix.activities.ProfileActivity;
import com.mobappdev.spotfix.activities.ReporterHomeActivity;
import com.mobappdev.spotfix.activities.TechnicianHomeActivity;
import com.mobappdev.spotfix.models.User;

/** Screen-to-screen navigation (Intents) in one place. */
public final class NavHelper {

    private NavHelper() {
    }

    /** After login/register: open the right home screen for the user's role and clear the back stack. */
    public static void openHomeFor(Activity from, User user) {
        Class<?> target = user.isTechnician() ? TechnicianHomeActivity.class : ReporterHomeActivity.class;
        Intent intent = new Intent(from, target);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        from.startActivity(intent);
        from.finish();
    }

    /** Logout or session lost: go to Login and clear the back stack. */
    public static void openLogin(Activity from) {
        Intent intent = new Intent(from, LoginActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        from.startActivity(intent);
        from.finish();
    }

    /**
     * Sets up the reporter bottom navigation (Home, New Report, History, Profile).
     *
     * @param selectedItem the tab to highlight on this screen
     * @param isTabScreen  true for the 4 tab screens; false for screens opened from a tab
     *                     (e.g. Report Detail), where tapping the highlighted tab should still navigate
     */
    public static void setupReporterNav(Activity activity, BottomNavigationView nav,
                                        @IdRes int selectedItem, boolean isTabScreen) {
        nav.setSelectedItemId(selectedItem);
        nav.setOnItemSelectedListener(item -> {
            if (item.getItemId() == selectedItem) return true;
            openTab(activity, item);
            return false; // keep this screen's tab highlighted (matters when we come Back to it)
        });
        nav.setOnItemReselectedListener(item -> {
            if (!isTabScreen) openTab(activity, item);
        });
    }

    /** Opens a reporter tab. Home stays at the bottom of the back stack, so Back returns to Home. */
    public static void openTab(Activity from, @IdRes int itemId) {
        Class<?> target;
        if (itemId == R.id.nav_new_report) {
            target = NewReportActivity.class;
        } else if (itemId == R.id.nav_history) {
            target = MyReportsActivity.class;
        } else if (itemId == R.id.nav_profile) {
            target = ProfileActivity.class;
        } else {
            target = ReporterHomeActivity.class;
        }
        if (from.getClass() == target) return;

        Intent intent = new Intent(from, target);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        from.startActivity(intent);
        from.overridePendingTransition(0, 0);
        if (!(from instanceof ReporterHomeActivity)) {
            from.finish();
        }
    }

    private static void openTab(Activity from, MenuItem item) {
        openTab(from, item.getItemId());
    }
}
