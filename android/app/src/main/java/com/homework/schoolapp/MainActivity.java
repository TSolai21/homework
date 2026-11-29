package com.homework.schoolapp;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            if (FirebaseApp.getApps(this).isEmpty()) {
                FirebaseOptions options = new FirebaseOptions.Builder()
                        .setApiKey("AIzaSyBq1XmGEO95ht9Uky2kJ4fsV_dZyAXsmZQ")
                        .setApplicationId("1:338061880180:android:668bd34febe84a6d7eda21")
                        .setGcmSenderId("338061880180")
                        .setProjectId("homework2376")
                        .setStorageBucket("homework2376.firebasestorage.app")
                        .build();
                FirebaseApp.initializeApp(this, options);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
