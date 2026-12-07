package com.mobappdev.spotfix.data;

import android.os.Handler;
import android.os.Looper;

import com.mobappdev.spotfix.models.Report;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.Constants;

import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * TEMPORARY in-memory "database" so the UI can be built and tested before Firebase is connected.
 * Data is lost when the app is closed.
 *
 * TODO(Ray): delete this class once AuthHelper / ReportHelper use Firebase Auth + Firestore.
 * Only AuthHelper and ReportHelper use it, so nothing else needs to change.
 */
final class FakeBackend {

    /** Fake network delay, so loading states can be seen. */
    private static final long DELAY_MS = 400;
    private static final Handler HANDLER = new Handler(Looper.getMainLooper());

    private static FakeBackend instance;

    final Map<String, User> usersByEmail = new HashMap<>();
    final Map<String, String> passwordsByEmail = new HashMap<>();
    final List<Report> reports = new ArrayList<>();
    private int nextUserId = 1;
    private int nextReportId = 1;

    static synchronized FakeBackend get() {
        if (instance == null) {
            instance = new FakeBackend();
        }
        return instance;
    }

    private FakeBackend() {
        seed();
    }

    static void later(Runnable action) {
        HANDLER.postDelayed(action, DELAY_MS);
    }

    User addUser(String name, String email, String password, String role) {
        User user = new User("uid_" + (nextUserId++), name, email, role);
        usersByEmail.put(email.toLowerCase(Locale.ROOT), user);
        passwordsByEmail.put(email.toLowerCase(Locale.ROOT), password);
        return user;
    }

    String newReportId() {
        return String.valueOf(nextReportId++);
    }

    /** Demo accounts and reports. Password for all accounts: 12345678 */
    private void seed() {
        User reporter = addUser("Demo Reporter", "reporter@spotfix.test", "12345678", Constants.ROLE_REPORTER);
        User other = addUser("Second Reporter", "other@spotfix.test", "12345678", Constants.ROLE_REPORTER);
        addUser("Demo Technician", "technician@spotfix.test", "12345678", Constants.ROLE_TECHNICIAN);

        long hour = 60L * 60 * 1000;
        long now = System.currentTimeMillis();

        addReport(reporter, "Wi-Fi or Internet", "Building A", "A-304", Constants.URGENCY_HIGH,
                Constants.STATUS_SUBMITTED, "Wi-Fi keeps disconnecting every few minutes during class.",
                new Date(now - 72 * hour), null);
        addReport(reporter, "Air Conditioning (AC)", "Building B", "B-210", Constants.URGENCY_MEDIUM,
                Constants.STATUS_IN_PROGRESS, "The AC is leaking water onto the desks near the window.",
                new Date(now - 26 * hour), null);
        addReport(reporter, "Electricity", "Building A", "A-101", Constants.URGENCY_LOW,
                Constants.STATUS_COMPLETED, "Power socket at the back row is not working.",
                new Date(now - 5 * hour), "Replaced the broken socket and tested it.");
        addReport(other, "Restrooms/Toilets", "Building C", "C-002", Constants.URGENCY_HIGH,
                Constants.STATUS_SUBMITTED, "Toilet in the second stall is clogged.",
                new Date(now - 2 * hour), null);
    }

    private void addReport(User reporter, String category, String building, String room, String urgency,
                           String status, String description, Date createdAt, String note) {
        Report r = new Report();
        r.setId(newReportId());
        r.setTitle(category);
        r.setCategory(category);
        r.setBuilding(building);
        r.setRoom(room);
        r.setLocation(building + ", Room " + room);
        r.setUrgency(urgency);
        r.setStatus(status);
        r.setDescription(description);
        r.setReporterId(reporter.getUid());
        r.setReporterName(reporter.getName());
        r.setReporterEmail(reporter.getEmail());
        r.setCreatedAt(createdAt);
        r.setTechnicianNote(note);
        reports.add(r);
    }
}
