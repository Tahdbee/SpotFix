package com.mobappdev.spotfix.activities;

import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.widget.ArrayAdapter;
import android.widget.RadioGroup;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.checkbox.MaterialCheckBox;
import com.google.android.material.textfield.TextInputEditText;
import com.google.android.material.textfield.TextInputLayout;
import com.mobappdev.spotfix.R;
import com.mobappdev.spotfix.data.AuthHelper;
import com.mobappdev.spotfix.data.DataCallback;
import com.mobappdev.spotfix.data.PhotoHelper;
import com.mobappdev.spotfix.data.ReportHelper;
import com.mobappdev.spotfix.models.Report;
import com.mobappdev.spotfix.models.User;
import com.mobappdev.spotfix.utils.Constants;
import com.mobappdev.spotfix.utils.NavHelper;
import com.mobappdev.spotfix.utils.PhotoPickerController;
import com.mobappdev.spotfix.utils.UiUtils;
import com.mobappdev.spotfix.utils.Validator;

/** "Report a Problem" form. New reports always start as "submitted". */
public class NewReportActivity extends AppCompatActivity {

    private Spinner spinnerCategory;
    private Spinner spinnerBuilding;
    private TextView tvCategoryError;
    private TextView tvBuildingError;
    private TextInputLayout tilRoom;
    private TextInputEditText etRoom;
    private RadioGroup rgUrgency;
    private TextView tvUrgencyError;
    private TextInputLayout tilDescription;
    private TextInputEditText etDescription;
    private TextView tvCounter;
    private MaterialCheckBox cbConfirm;
    private TextView tvConfirmError;
    private MaterialButton btnSubmit;
    private PhotoPickerController photoPicker;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        User user = AuthHelper.get().getCurrentUser();
        if (user == null) {
            NavHelper.openLogin(this);
            return;
        }
        setContentView(R.layout.activity_new_report);
        UiUtils.setupEdgeToEdge(this, findViewById(R.id.root));
        UiUtils.bindHeader(this, user);
        NavHelper.setupReporterNav(this, findViewById(R.id.bottom_nav), R.id.nav_new_report, true);
        UiUtils.setAccentTitle(findViewById(R.id.tv_screen_title), R.string.new_report_title, R.string.new_report_title_accent);

        spinnerCategory = findViewById(R.id.spinner_category);
        spinnerBuilding = findViewById(R.id.spinner_building);
        tvCategoryError = findViewById(R.id.tv_category_error);
        tvBuildingError = findViewById(R.id.tv_building_error);
        tilRoom = findViewById(R.id.til_room);
        etRoom = findViewById(R.id.et_room);
        rgUrgency = findViewById(R.id.rg_urgency);
        tvUrgencyError = findViewById(R.id.tv_urgency_error);
        tilDescription = findViewById(R.id.til_description);
        etDescription = findViewById(R.id.et_description);
        tvCounter = findViewById(R.id.tv_description_counter);
        cbConfirm = findViewById(R.id.cb_confirm);
        tvConfirmError = findViewById(R.id.tv_confirm_error);
        btnSubmit = findViewById(R.id.btn_submit);
        photoPicker = new PhotoPickerController(this, findViewById(R.id.photo_picker));

        setUpSpinner(spinnerCategory, R.array.category_options);
        setUpSpinner(spinnerBuilding, R.array.building_options);

        // Live "68 / 10 min characters" counter
        updateCounter();
        etDescription.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) { }
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) { }
            @Override public void afterTextChanged(Editable s) {
                updateCounter();
            }
        });

        // Clear an error as soon as the user fixes that field
        rgUrgency.setOnCheckedChangeListener((group, checkedId) -> UiUtils.showError(tvUrgencyError, 0));
        cbConfirm.setOnCheckedChangeListener((button, checked) -> {
            if (checked) UiUtils.showError(tvConfirmError, 0);
        });

        findViewById(R.id.btn_cancel).setOnClickListener(v -> finish());
        btnSubmit.setOnClickListener(v -> attemptSubmit());
    }

    private void setUpSpinner(Spinner spinner, int arrayRes) {
        ArrayAdapter<CharSequence> adapter = ArrayAdapter.createFromResource(this, arrayRes, R.layout.item_spinner);
        adapter.setDropDownViewResource(R.layout.item_spinner_dropdown);
        spinner.setAdapter(adapter);
    }

    private void updateCounter() {
        String text = etDescription.getText() == null ? "" : etDescription.getText().toString().trim();
        tvCounter.setText(getString(R.string.description_counter, text.length()));
    }

    private void attemptSubmit() {
        boolean ok = true;

        // Category + building: position 0 is the "Select ..." placeholder
        if (spinnerCategory.getSelectedItemPosition() == 0) {
            UiUtils.showError(tvCategoryError, R.string.error_category_required);
            ok = false;
        } else {
            UiUtils.showError(tvCategoryError, 0);
        }
        if (spinnerBuilding.getSelectedItemPosition() == 0) {
            UiUtils.showError(tvBuildingError, R.string.error_building_required);
            ok = false;
        } else {
            UiUtils.showError(tvBuildingError, 0);
        }

        String room = etRoom.getText() == null ? "" : etRoom.getText().toString().trim();
        tilRoom.setError(Validator.isEmpty(room) ? getString(R.string.error_required) : null);
        if (Validator.isEmpty(room)) ok = false;

        String urgency = selectedUrgency();
        if (urgency == null) {
            UiUtils.showError(tvUrgencyError, R.string.error_urgency_required);
            ok = false;
        }

        String description = etDescription.getText() == null ? "" : etDescription.getText().toString().trim();
        if (Validator.isEmpty(description)) {
            tilDescription.setError(getString(R.string.error_required));
            ok = false;
        } else if (!Validator.isValidDescription(description)) {
            tilDescription.setError(getString(R.string.error_description_short));
            ok = false;
        } else {
            tilDescription.setError(null);
        }

        if (!photoPicker.validate()) ok = false;

        if (!cbConfirm.isChecked()) {
            UiUtils.showError(tvConfirmError, R.string.error_confirm_required);
            ok = false;
        }

        if (!ok) {
            Toast.makeText(this, R.string.error_fix_fields, Toast.LENGTH_SHORT).show();
            return;
        }

        String category = spinnerCategory.getSelectedItem().toString();
        String building = spinnerBuilding.getSelectedItem().toString();

        Report report = new Report();
        report.setTitle(category);
        report.setCategory(category);
        report.setBuilding(building);
        report.setRoom(room);
        report.setLocation(getString(R.string.location_format, building, room));
        report.setUrgency(urgency);
        report.setDescription(description);
        submit(report);
    }

    private String selectedUrgency() {
        int id = rgUrgency.getCheckedRadioButtonId();
        if (id == R.id.rb_low) return Constants.URGENCY_LOW;
        if (id == R.id.rb_medium) return Constants.URGENCY_MEDIUM;
        if (id == R.id.rb_high) return Constants.URGENCY_HIGH;
        return null;
    }

    private void submit(Report report) {
        UiUtils.setLoading(btnSubmit, true, R.string.btn_submit_complaint);
        PhotoHelper.uploadPhoto(this, photoPicker.getSelectedPath(), new DataCallback<String>() {
            @Override
            public void onSuccess(String photoUrl) {
                report.setPhotoUrl(photoUrl);
                ReportHelper.get().createReport(report, new DataCallback<Report>() {
                    @Override
                    public void onSuccess(Report saved) {
                        if (isFinishing()) return;
                        Toast.makeText(NewReportActivity.this, R.string.report_submitted, Toast.LENGTH_SHORT).show();
                        NavHelper.openTab(NewReportActivity.this, R.id.nav_history);
                    }

                    @Override
                    public void onError(int messageRes) {
                        showSubmitError(messageRes);
                    }
                });
            }

            @Override
            public void onError(int messageRes) {
                showSubmitError(messageRes);
            }
        });
    }

    private void showSubmitError(int messageRes) {
        if (isFinishing()) return;
        UiUtils.setLoading(btnSubmit, false, R.string.btn_submit_complaint);
        Toast.makeText(this, messageRes, Toast.LENGTH_SHORT).show();
    }
}
