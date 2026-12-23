package com.onurbaykal.tennis;

import android.app.Application;
import com.google.android.gms.games.PlayGamesSdk;

public class TennisApplication extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        // Google signs the player in by itself from here, if they have a Play Games profile.
        if (PlayGamesPlugin.isConfigured(this)) PlayGamesSdk.initialize(this);
    }
}
