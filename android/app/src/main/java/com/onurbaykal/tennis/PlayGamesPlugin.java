package com.onurbaykal.tennis;

import android.content.Context;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.AchievementsClient;
import com.google.android.gms.games.AuthenticationResult;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.tasks.Task;
import org.json.JSONException;
import org.json.JSONObject;

/** Google Play Games for the web game: sign-in and achievements. The other half is src/core/playgames.js. */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {

    /** False until the Play Console ids are in res/values/games-ids.xml. */
    static boolean isConfigured(Context context) {
        return !"0".equals(context.getString(R.string.app_id));
    }

    /** { available, connected }: whether Play Games is set up, and whether the player is signed in. */
    @PluginMethod
    public void status(PluginCall call) {
        if (!isConfigured(getContext())) {
            resolveStatus(call, false, false);
            return;
        }
        report(call, PlayGames.getGamesSignInClient(getActivity()).isAuthenticated());
    }

    /** Ask the player to sign in, or to make a Play Games profile. */
    @PluginMethod
    public void signIn(PluginCall call) {
        if (!isConfigured(getContext())) {
            resolveStatus(call, false, false);
            return;
        }
        report(call, PlayGames.getGamesSignInClient(getActivity()).signIn());
    }

    /** { unlock: [id], steps: [{ id, n }] }. Play services stores these while offline and sends them later. */
    @PluginMethod
    public void sync(PluginCall call) {
        if (!isConfigured(getContext())) {
            call.reject("Play Games is not set up");
            return;
        }
        AchievementsClient client = PlayGames.getAchievementsClient(getActivity());
        JSArray unlock = call.getArray("unlock", new JSArray());
        JSArray steps = call.getArray("steps", new JSArray());
        try {
            for (int i = 0; i < unlock.length(); i++) client.unlock(unlock.getString(i));
            for (int i = 0; i < steps.length(); i++) {
                JSONObject s = steps.getJSONObject(i);
                client.setSteps(s.getString("id"), s.getInt("n"));
            }
            call.resolve();
        } catch (JSONException e) {
            call.reject("Bad achievement list", e);
        }
    }

    /** Google's own achievements screen, on top of the game. Resolves when it is closed. */
    @PluginMethod
    public void showAchievements(PluginCall call) {
        if (!isConfigured(getContext())) {
            call.reject("Play Games is not set up");
            return;
        }
        PlayGames.getAchievementsClient(getActivity())
            .getAchievementsIntent()
            .addOnSuccessListener((intent) -> startActivityForResult(call, intent, "achievementsClosed"))
            .addOnFailureListener((e) -> call.reject("Could not open achievements", e));
    }

    @ActivityCallback
    private void achievementsClosed(PluginCall call, ActivityResult result) {
        if (call != null) call.resolve();
    }

    private void report(PluginCall call, Task<AuthenticationResult> task) {
        task.addOnCompleteListener((t) -> resolveStatus(call, true, t.isSuccessful() && t.getResult().isAuthenticated()));
    }

    private void resolveStatus(PluginCall call, boolean available, boolean connected) {
        JSObject r = new JSObject();
        r.put("available", available);
        r.put("connected", connected);
        call.resolve(r);
    }
}
