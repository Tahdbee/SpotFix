package com.mobappdev.spotfix.utils;

import android.app.Activity;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.format.DateUtils;
import android.text.style.StyleSpan;
import android.text.style.TypefaceSpan;
import android.view.View;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.StringRes;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.widget.TextViewCompat;

import com.google.android.material.button.MaterialButton;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.models.User;

import java.text.DateFormat;
import java.util.Date;
import java.util.Locale;

/** Small UI helpers shared by all screens. */
public final class UiUtils {

    /** Font for the italic accent word in titles ("Spot*Fix*", "User *Profile*"). TODO(Abyan): final font */
    public static final String ACCENT_FONT_FAMILY = "serif";

    private UiUtils() {
    }

    // ---------------- Screen setup ----------------

    /**
     * Draws the app behind the status/navigation bars (required on new Android versions)
     * and adds padding to {@code root} so nothing is hidden behind them or the keyboard.
     */
    public static void setupEdgeToEdge(AppCompatActivity activity, View root) {
        EdgeToEdge.enable(activity);
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView());
        controller.setAppearanceLightStatusBars(true);      // dark icons on our light background
        controller.setAppearanceLightNavigationBars(true);

        final int left = root.getPaddingLeft();
        final int top = root.getPaddingTop();
        final int right = root.getPaddingRight();
        final int bottom = root.getPaddingBottom();
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(left + bars.left, top + bars.top, right + bars.right,
                    bottom + Math.max(bars.bottom, ime.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
    }

    /** Fills the shared header (include_header.xml): wordmark + user chip. */
    public static void bindHeader(Activity activity, User user) {
        TextView wordmark = activity.findViewById(R.id.tv_wordmark);
        if (wordmark != null) {
            wordmark.setText(accent(activity.getString(R.string.app_name), activity.getString(R.string.wordmark_accent)));
        }
        if (user == null) {
            return;
        }
        TextView initials = activity.findViewById(R.id.tv_header_initials);
        TextView name = activity.findViewById(R.id.tv_header_name);
        TextView role = activity.findViewById(R.id.tv_header_role);
        if (initials != null) initials.setText(initials(user.getName()));
        if (name != null) name.setText(user.getName());
        if (role != null) role.setText(roleLabel(activity, user.getRole()));
    }

    // ---------------- Text ----------------

    /** Makes {@code accentPart} inside {@code full} italic serif, e.g. accent("User Profile", "Profile"). */
    public static CharSequence accent(String full, String accentPart) {
        if (full == null) return "";
        if (accentPart == null || accentPart.isEmpty()) return full;
        int start = full.lastIndexOf(accentPart);
        if (start < 0) return full;
        int end = start + accentPart.length();
        SpannableString text = new SpannableString(full);
        text.setSpan(new StyleSpan(Typeface.ITALIC), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        text.setSpan(new TypefaceSpan(ACCENT_FONT_FAMILY), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return text;
    }

    /** Sets a title from a string resource with its accent word, e.g. "My *Report*". */
    public static void setAccentTitle(TextView view, @StringRes int fullRes, @StringRes int accentRes) {
        Context c = view.getContext();
        view.setText(accent(c.getString(fullRes), c.getString(accentRes)));
    }

    /** "Selly Putri" -> "SP", "ray" -> "R". */
    public static String initials(String name) {
        if (name == null || name.trim().isEmpty()) return "?";
        String[] parts = name.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length && sb.length() < 2; i++) {
            sb.append(parts[i].charAt(0));
        }
        return sb.toString().toUpperCase(Locale.getDefault());
    }

    /** Short ID for display: Firestore IDs are long, so only the first 6 characters are shown. */
    public static String reportLabel(Context context, String id) {
        String shortId = id == null ? "" : (id.length() <= 6 ? id : id.substring(0, 6).toUpperCase(Locale.US));
        return context.getString(R.string.report_id, shortId);
    }

    public static CharSequence timeAgo(Date date) {
        if (date == null) return "";
        return DateUtils.getRelativeTimeSpanString(date.getTime(), System.currentTimeMillis(),
                DateUtils.MINUTE_IN_MILLIS);
    }

    public static String formatDate(Date date) {
        if (date == null) return "";
        return DateFormat.getDateInstance(DateFormat.MEDIUM).format(date);
    }

    public static String roleLabel(Context context, String role) {
        return context.getString(Constants.ROLE_TECHNICIAN.equals(role) ? R.string.role_technician : R.string.role_reporter);
    }

    public static String statusLabel(Context context, String status) {
        if (Constants.STATUS_IN_PROGRESS.equals(status)) return context.getString(R.string.status_in_progress);
        if (Constants.STATUS_COMPLETED.equals(status)) return context.getString(R.string.status_completed);
        return context.getString(R.string.status_submitted);
    }

    public static String urgencyLabel(Context context, String urgency) {
        if (Constants.URGENCY_HIGH.equals(urgency)) return context.getString(R.string.urgency_high);
        if (Constants.URGENCY_MEDIUM.equals(urgency)) return context.getString(R.string.urgency_medium);
        return context.getString(R.string.urgency_low);
    }

    // ---------------- Pills & tags ----------------

    /** Status pill: Submitted (blue) / In Progress (amber) / Completed (green). */
    public static void bindStatus(TextView pill, String status) {
        int bg;
        int textColor;
        if (Constants.STATUS_IN_PROGRESS.equals(status)) {
            bg = R.drawable.bg_pill_in_progress;
            textColor = R.color.pill_in_progress_text;
        } else if (Constants.STATUS_COMPLETED.equals(status)) {
            bg = R.drawable.bg_pill_completed;
            textColor = R.color.pill_completed_text;
        } else {
            bg = R.drawable.bg_pill_submitted;
            textColor = R.color.pill_submitted_text;
        }
        applyColors(pill, bg, textColor);
        pill.setText(statusLabel(pill.getContext(), status));
    }

    /** Priority tag: High / Medium / Low with a signal-bars icon. */
    public static void bindPriority(TextView tag, String urgency) {
        int bg;
        int textColor;
        if (Constants.URGENCY_HIGH.equals(urgency)) {
            bg = R.drawable.bg_tag;
            textColor = R.color.priority_high_text;
        } else if (Constants.URGENCY_MEDIUM.equals(urgency)) {
            bg = R.drawable.bg_tag;
            textColor = R.color.priority_medium_text;
        } else {
            bg = R.drawable.bg_tag_low;
            textColor = R.color.priority_low_text;
        }
        applyColors(tag, bg, textColor);
        tag.setText(urgencyLabel(tag.getContext(), urgency));
    }

    private static void applyColors(TextView view, int backgroundRes, int textColorRes) {
        int color = ContextCompat.getColor(view.getContext(), textColorRes);
        view.setBackgroundResource(backgroundRes);
        view.setTextColor(color);
        TextViewCompat.setCompoundDrawableTintList(view, ColorStateList.valueOf(color));
    }

    // ---------------- Forms ----------------

    /** Shows an error message in a small error TextView. Pass 0 to hide it. */
    public static void showError(TextView errorView, @StringRes int messageRes) {
        if (messageRes == 0) {
            errorView.setText(null);
            errorView.setVisibility(View.GONE);
        } else {
            errorView.setText(messageRes);
            errorView.setVisibility(View.VISIBLE);
        }
    }

    /** Disables a button and shows "Please wait…" while something is loading. */
    public static void setLoading(MaterialButton button, boolean loading, @StringRes int normalText) {
        button.setEnabled(!loading);
        button.setText(loading ? R.string.loading : normalText);
    }

    /** Fills one include_info_row.xml row. */
    public static void bindInfoRow(View row, @StringRes int labelRes, CharSequence value) {
        ((TextView) row.findViewById(R.id.tv_info_label)).setText(labelRes);
        ((TextView) row.findViewById(R.id.tv_info_value)).setText(value);
    }
}
