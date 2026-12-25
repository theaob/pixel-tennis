package com.onurbaykal.tennis;

import android.speech.tts.TextToSpeech;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/**
 * The umpire's voice, read by the phone's text-to-speech engine: Android's WebView has no
 * speechSynthesis of its own. The other half is speak() in src/core/audio.js.
 */
@CapacitorPlugin(name = "Voice")
public class VoicePlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ready = false;
    /** A call made while the engine was still starting. */
    private PluginCall waiting;

    /** The engine takes a moment to start, so do it with the app rather than at the first call. */
    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), this::onEngine);
    }

    private synchronized void onEngine(int status) {
        if (status == TextToSpeech.SUCCESS && tts != null) {
            // The calls are in English. Without an English voice the phone's own one still reads them.
            tts.setLanguage(Locale.US);
            ready = true;
        }
        if (waiting != null) say(waiting);
        waiting = null;
    }

    /** { text, rate, pitch }: say it now, cutting off the line before. */
    @PluginMethod
    public synchronized void speak(PluginCall call) {
        if (ready) {
            say(call);
            return;
        }
        if (waiting != null) waiting.resolve(); // only the newest call is still worth hearing
        waiting = call;
    }

    private void say(PluginCall call) {
        if (!ready) {
            call.reject("No text-to-speech on this phone");
            return;
        }
        tts.setSpeechRate(call.getFloat("rate", 1f));
        tts.setPitch(call.getFloat("pitch", 1f));
        int r = tts.speak(call.getString("text", ""), TextToSpeech.QUEUE_FLUSH, null, "umpire");
        if (r == TextToSpeech.SUCCESS) call.resolve();
        else call.reject("Text-to-speech failed");
    }

    @Override
    protected synchronized void handleOnPause() {
        if (ready) tts.stop();
    }

    @Override
    protected synchronized void handleOnDestroy() {
        ready = false;
        if (tts != null) tts.shutdown();
        tts = null;
    }
}
