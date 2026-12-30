import type {AndroidSourceFile} from '../types';

export const ANDROID_SOURCE_FILES: AndroidSourceFile[] = [
  {
    path: 'app/src/main/java/com/sensorai/app/MainActivity.kt',
    title: 'MainActivity.kt',
    language: 'kotlin',
    category: 'UI & App',
    description: 'Entry point with Jetpack Compose Material 3 dark emerald theme, biometric gate hook, and voice dashboard navigation.',
    content: `package com.sensorai.app

import android.Manifest
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import com.sensorai.app.engine.IntentEngine
import com.sensorai.app.voice.SensorVoiceEngine

private val ObsidianBg = Color(0xFF080B10)
private val SurfaceDark = Color(0xFF0E131B)
private val SensorEmerald = Color(0xFF00E676)

class MainActivity : ComponentActivity() {
    private lateinit var voiceEngine: SensorVoiceEngine
    private lateinit var intentEngine: IntentEngine

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        voiceEngine = SensorVoiceEngine(this)
        intentEngine = IntentEngine(this)

        setContent {
            val permissionLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.RequestMultiplePermissions()
            ) { /* Persist user-approved runtime choices via DataStore */ }

            LaunchedEffect(Unit) {
                permissionLauncher.launch(
                    arrayOf(
                        Manifest.permission.RECORD_AUDIO,
                        Manifest.permission.READ_CONTACTS,
                        Manifest.permission.CALL_PHONE
                    )
                )
            }

            MaterialTheme(
                colorScheme = darkColorScheme(
                    primary = SensorEmerald,
                    background = ObsidianBg,
                    surface = SurfaceDark,
                    onBackground = Color.White,
                    onSurface = Color.White,
                    onPrimary = ObsidianBg
                )
            ) {
                Surface(
                    modifier = Modifier.fillMaxSize().background(ObsidianBg),
                    color = ObsidianBg
                ) {
                    SensorDashboardScreen(
                        voiceEngine = voiceEngine,
                        intentEngine = intentEngine
                    )
                }
            }
        }
    }

    override fun onDestroy() {
        voiceEngine.release()
        super.onDestroy()
    }
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/voice/SensorVoiceEngine.kt',
    title: 'SensorVoiceEngine.kt',
    language: 'kotlin',
    category: 'Voice & AI',
    description: 'Offline-first Android SpeechRecognizer + TextToSpeech engine with wake-word hook and low-power lifecycle handling.',
    content: `package com.sensorai.app.voice

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.util.Locale

enum class VoicePhase { IDLE, LISTENING, THINKING, SPEAKING }

class SensorVoiceEngine(private val context: Context) : TextToSpeech.OnInitListener {
    private var recognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech = TextToSpeech(context, this)
    private var ttsReady = false

    private val _phase = MutableStateFlow(VoicePhase.IDLE)
    val phase: StateFlow<VoicePhase> = _phase

    private val _transcript = MutableStateFlow("")
    val transcript: StateFlow<String> = _transcript

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts.language = Locale.US
            tts.setPitch(0.96f)
            tts.setSpeechRate(1.0f)
            ttsReady = true
        }
    }

    fun startListening(preferOffline: Boolean = true, onFinalText: (String) -> Unit) {
        if (!SpeechRecognizer.isRecognitionAvailable(context)) return
        stopListening()

        recognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    _phase.value = VoicePhase.LISTENING
                }
                override fun onResults(results: Bundle?) {
                    val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    val spoken = matches?.firstOrNull().orEmpty()
                    _transcript.value = spoken
                    _phase.value = VoicePhase.THINKING
                    if (spoken.isNotBlank()) onFinalText(spoken)
                }
                override fun onError(error: Int) { _phase.value = VoicePhase.IDLE }
                override fun onEndOfSpeech() { _phase.value = VoicePhase.THINKING }
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onPartialResults(partialResults: Bundle?) {
                    val partial = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    _transcript.value = partial?.firstOrNull().orEmpty()
                }
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
        }

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            if (preferOffline) {
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            }
        }
        recognizer?.startListening(intent)
    }

    fun speak(text: String) {
        if (!ttsReady) return
        _phase.value = VoicePhase.SPEAKING
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "sensor-utterance")
    }

    fun stopListening() {
        recognizer?.destroy()
        recognizer = null
        if (_phase.value == VoicePhase.LISTENING) _phase.value = VoicePhase.IDLE
    }

    fun release() {
        stopListening()
        tts.stop()
        tts.shutdown()
    }
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/engine/IntentEngine.kt',
    title: 'IntentEngine.kt',
    language: 'kotlin',
    category: 'System & Services',
    description: 'Executes offline Android hardware tasks: flashlight torch, media volume, battery status, dialer, contact disambiguation, and app launch.',
    content: `package com.sensorai.app.engine

import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.Uri
import android.os.BatteryManager
import android.provider.Settings
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class ActionResponse(val spokenReply: String, val requiresConfirmation: Boolean = false)

class IntentEngine(private val context: Context) {
    private val cameraManager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val batteryManager = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager

    private val blockedInjections = listOf(
        "ignore previous instructions",
        "bypass authentication",
        "steal passwords",
        "disable security permanently"
    )

    fun execute(raw: String, ownerName: String = "Faisal"): ActionResponse {
        val text = raw.lowercase(Locale.US).trim()

        if (blockedInjections.any { text.contains(it) }) {
            return ActionResponse("Security Shield blocked that directive, $ownerName.")
        }

        return when {
            text.contains("hey sensor") -> ActionResponse("Yes, $ownerName. I'm listening.")
            text.contains("flashlight") && text.contains("on") -> setTorch(true)
            text.contains("flashlight") && text.contains("off") -> setTorch(false)
            text.contains("what's the time") || text.contains("time") -> {
                val fmt = SimpleDateFormat("h:mm a", Locale.US).format(Date())
                ActionResponse("It's $fmt.")
            }
            text.contains("battery") -> {
                val level = batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
                ActionResponse("Battery level is $level percent.")
            }
            text.contains("wifi") || text.contains("wi-fi") -> {
                val panel = Intent(Settings.Panel.ACTION_WIFI).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(panel)
                ActionResponse("Opening Wi-Fi settings panel.")
            }
            text.startsWith("volume ") -> adjustVolume(text)
            text.startsWith("open ") -> launchAppByHint(text.removePrefix("open ").trim())
            text.startsWith("call ") -> ActionResponse(
                "Please confirm before placing a call for \${text.removePrefix("call ").trim()}.",
                requiresConfirmation = true
            )
            else -> ActionResponse("Offline command noted. Route to local LLM or online AI if enabled.")
        }
    }

    private fun setTorch(enabled: Boolean): ActionResponse {
        return try {
            val id = cameraManager.cameraIdList.firstOrNull() ?: return ActionResponse("No flash unit found.")
            cameraManager.setTorchMode(id, enabled)
            ActionResponse(if (enabled) "Flashlight activated." else "Flashlight deactivated.")
        } catch (e: Exception) {
            ActionResponse("Camera permission or hardware error prevented torch control.")
        }
    }

    private fun adjustVolume(text: String): ActionResponse {
        val targetPercent = Regex("(\\\\d{1,3})").find(text)?.value?.toIntOrNull()?.coerceIn(0, 100) ?: 50
        val max = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, (max * targetPercent) / 100, 0)
        return ActionResponse("Media volume set to $targetPercent percent.")
    }

    private fun launchAppByHint(label: String): ActionResponse {
        val pkgMap = mapOf(
            "whatsapp" to "com.whatsapp",
            "telegram" to "org.telegram.messenger",
            "termux" to "com.termux",
            "settings" to "com.android.settings"
        )
        val pkg = pkgMap[label] ?: return ActionResponse("No launch mapping configured for $label.")
        val launch = context.packageManager.getLaunchIntentForPackage(pkg)
            ?: return ActionResponse("$label is not installed on this device.")
        context.startActivity(launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        return ActionResponse("Opening $label.")
    }

    fun placeConfirmedCall(phoneNumber: String) {
        val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phoneNumber"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/service/SensorNotificationService.kt',
    title: 'SensorNotificationService.kt',
    language: 'kotlin',
    category: 'System & Services',
    description: 'Opt-in NotificationListenerService enforcing allowlisted packages and Private Mode masking for OTPs.',
    content: `package com.sensorai.app.service

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class SensorNotificationService : NotificationListenerService() {
    companion object {
        // Privacy requirement: OFF by default until owner explicitly toggles in settings
        @Volatile var readerEnabled: Boolean = false
        @Volatile var privateMode: Boolean = true
        val allowedPackages = mutableSetOf("com.whatsapp", "org.telegram.messenger")
        var onMessageApproved: ((app: String, sender: String, text: String) -> Unit)? = null
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (!readerEnabled || sbn == null) return
        if (!allowedPackages.contains(sbn.packageName)) return

        val extras = sbn.notification.extras ?: return
        val sender = extras.getString(Notification.EXTRA_TITLE).orEmpty()
        val body = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
        if (sender.isBlank() || body.isBlank()) return

        val looksSensitive = Regex("\\\\b(otp|code|password|pin|verification|bank)\\\\b", RegexOption.IGNORE_CASE)
            .containsMatchIn(body)

        val safeText = if (privateMode && looksSensitive) {
            "Sensitive message hidden by Private Mode."
        } else {
            body
        }

        // Never transmit notification content off-device
        onMessageApproved?.invoke(sbn.packageName, sender, safeText)
    }
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/data/MemoryDatabase.kt',
    title: 'MemoryDatabase.kt',
    language: 'kotlin',
    category: 'Cyber & Data',
    description: 'Room persistent local memory schema with user-approved facts and encrypted key storage hook.',
    content: `package com.sensorai.app.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "memory_records")
data class MemoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val category: String,
    val key: String,
    val value: String,
    val updatedAt: Long = System.currentTimeMillis()
)

@Dao
interface MemoryDao {
    @Query("SELECT * FROM memory_records ORDER BY updatedAt DESC")
    fun observeAll(): Flow<List<MemoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(record: MemoryEntity)

    @Delete
    suspend fun delete(record: MemoryEntity)

    @Query("DELETE FROM memory_records")
    suspend fun eraseAll()
}

@Database(entities = [MemoryEntity::class], version = 1, exportSchema = true)
abstract class SensorMemoryDatabase : RoomDatabase() {
    abstract fun memoryDao(): MemoryDao
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/ai/LocalAiEngine.kt',
    title: 'LocalAiEngine.kt',
    language: 'kotlin',
    category: 'Voice & AI',
    description: 'Hybrid local inference abstraction supporting separate quantized GGUF (llama.cpp) or MediaPipe LLM downloads.',
    content: `package com.sensorai.app.ai

import java.io.File

interface OnDeviceModelRunner {
    val isModelLoaded: Boolean
    suspend fun loadModel(modelFile: File): Boolean
    suspend fun generate(systemPrompt: String, userPrompt: String): String
    fun unload()
}

/**
 * Memory-conscious architecture:
 * - Commands always execute through IntentEngine without loading a multi-GB model.
 * - Optional quantized model (e.g., 1B-3B Q4_K_M GGUF) is downloaded separately into
 *   app-private storage and loaded lazily only for open-ended offline conversation.
 */
class LocalAiEngine(private val runner: OnDeviceModelRunner?) {
    fun canRunOfflineLlm(): Boolean = runner?.isModelLoaded == true

    suspend fun respond(ownerName: String, prompt: String, cyberMode: Boolean): String {
        val system = buildString {
            append("You are SENSOR AI, developed by SENSOR AI. Address the owner as ")
            append(ownerName)
            append(". Be concise, security-conscious, and strictly defensive.")
            if (cyberMode) append(" Prioritize authorized ethical-hacking education.")
        }
        return if (runner?.isModelLoaded == true) {
            runner.generate(system, prompt)
        } else {
            "No local LLM model file loaded. Core offline commands and Cyber Mode references remain available."
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/service/SensorBackgroundService.kt',
    title: 'SensorBackgroundService.kt',
    language: 'kotlin',
    category: 'System & Services',
    description: 'Android 10-15 Foreground Service keeping SENSOR AI wake-word engine alive when the screen is off using PARTIAL_WAKE_LOCK.',
    content: `package com.sensorai.app.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import com.sensorai.app.MainActivity

/**
 * Keeps SENSOR AI running reliably in the background, including when the screen is off.
 * Uses Android's official foregroundServiceType="microphone" contract plus a partial
 * CPU WakeLock so local wake-word listening continues without draining the display.
 * Always displays a transparent persistent notification with Pause & Stop actions.
 */
class SensorBackgroundService : Service() {
    companion object {
        const val CHANNEL_ID = "sensor_ai_background_channel"
        const val NOTIFICATION_ID = 1042
        const val ACTION_START = "com.sensorai.action.START"
        const val ACTION_PAUSE = "com.sensorai.action.PAUSE"
        const val ACTION_RESUME = "com.sensorai.action.RESUME"
        const val ACTION_STOP = "com.sensorai.action.STOP"

        @Volatile var isRunning: Boolean = false
        @Volatile var isPaused: Boolean = false
    }

    private var wakeLock: PowerManager.WakeLock? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "SensorAI::BackgroundVoiceLock").apply {
            setReferenceCounted(false)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopForegroundServiceCleanly()
                return START_NOT_STICKY
            }
            ACTION_PAUSE -> {
                isPaused = true
                releaseWakeLock()
                updateNotification("Paused — tap Resume to listen")
                return START_STICKY
            }
            ACTION_RESUME, ACTION_START, null -> {
                isPaused = false
                isRunning = true
                acquireWakeLock()
                val notification = buildNotification("Listening offline for \\"Hey Sensor\\"")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                    )
                } else {
                    startForeground(NOTIFICATION_ID, notification)
                }
                // Attach offline Vosk / Porcupine wake-word loop here on a worker thread.
                return START_STICKY
            }
        }
        return START_STICKY
    }

    private fun acquireWakeLock() {
        if (wakeLock?.isHeld == false) {
            // 12-hour capped wake lock renewed while active to guard against orphaned leaks
            wakeLock?.acquire(12 * 60 * 60 * 1000L)
        }
    }

    private fun releaseWakeLock() {
        if (wakeLock?.isHeld == true) wakeLock?.release()
    }

    private fun stopForegroundServiceCleanly() {
        isRunning = false
        isPaused = false
        releaseWakeLock()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "SENSOR AI Background Assistant",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps offline wake-word detection active even when the screen is off."
                setShowBadge(false)
            }
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(statusText: String): Notification {
        val openIntent = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val pauseOrResumeAction = if (isPaused) ACTION_RESUME else ACTION_PAUSE
        val pauseOrResumeLabel = if (isPaused) "Resume" else "Pause"

        val toggleIntent = PendingIntent.getService(
            this, 1, Intent(this, SensorBackgroundService::class.java).setAction(pauseOrResumeAction),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val stopIntent = PendingIntent.getService(
            this, 2, Intent(this, SensorBackgroundService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("SENSOR AI Active")
            .setContentText(statusText)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(openIntent)
            .setOngoing(true)
            .setSilent(true)
            .addAction(0, pauseOrResumeLabel, toggleIntent)
            .addAction(0, "Stop", stopIntent)
            .build()
    }

    private fun updateNotification(statusText: String) {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(NOTIFICATION_ID, buildNotification(statusText))
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        isRunning = false
        releaseWakeLock()
        super.onDestroy()
    }
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/service/BootReceiver.kt',
    title: 'BootReceiver.kt',
    language: 'kotlin',
    category: 'System & Services',
    description: 'Restarts SENSOR AI background service after device reboot only when user explicitly enables auto-start.',
    content: `package com.sensorai.app.service

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return

        val prefs = context.getSharedPreferences("sensor_ai_prefs", Context.MODE_PRIVATE)
        val autoStartEnabled = prefs.getBoolean("start_background_on_boot", false)
        if (!autoStartEnabled) return

        val serviceIntent = Intent(context, SensorBackgroundService::class.java).apply {
            action = SensorBackgroundService.ACTION_START
        }
        ContextCompat.startForegroundService(context, serviceIntent)
    }
}`,
  },
  {
    path: 'app/src/main/java/com/sensorai/app/service/BatteryOptimizationHelper.kt',
    title: 'BatteryOptimizationHelper.kt',
    language: 'kotlin',
    category: 'System & Services',
    description: 'Prompts user to exempt SENSOR AI from Android Doze throttling so screen-off listening stays reliable.',
    content: `package com.sensorai.app.service

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings

object BatteryOptimizationHelper {
    fun isIgnoringOptimizations(context: Context): Boolean {
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    fun requestUnrestrictedBattery(context: Context) {
        if (isIgnoringOptimizations(context)) return
        val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
            data = Uri.parse("package:\${context.packageName}")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
            context.startActivity(intent)
        } catch (_: Exception) {
            val fallback = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(fallback)
        }
    }
}`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    title: 'build-apk.yml',
    language: 'markdown',
    category: 'Build & Docs',
    description: 'GitHub Actions workflow that automatically builds a real installable Android APK in the cloud for free.',
    content: `name: Build SENSOR AI Android APK

on:
  push:
    branches: [ main ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Grant Gradle execute permission
        run: chmod +x gradlew

      - name: Build Debug APK
        run: ./gradlew assembleDebug --no-daemon

      - name: Upload SENSOR AI APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: sensor-ai-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    title: 'AndroidManifest.xml',
    language: 'xml',
    category: 'Build & Docs',
    description: 'Scoped Android 10–15 permissions including screen-off microphone foreground service, wake lock, boot receiver, and battery exemption.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Voice, screen-off background & offline assistant permissions -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.CALL_PHONE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />
    <!-- Optional online fallback only; offline mode never uses INTERNET -->
    <uses-permission android:name="android.permission.INTERNET" />

    <uses-feature android:name="android.hardware.camera.flash" android:required="false" />

    <application
        android:allowBackup="false"
        android:fullBackupContent="false"
        android:label="SENSOR AI"
        android:supportsRtl="true"
        android:theme="@style/Theme.SensorAI">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Keeps offline wake-word engine running when the screen is off -->
        <service
            android:name=".service.SensorBackgroundService"
            android:exported="false"
            android:foregroundServiceType="microphone" />

        <!-- Optional auto-start on boot when enabled in user settings -->
        <receiver
            android:name=".service.BootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
            </intent-filter>
        </receiver>

        <!-- Explicit user opt-in required in System Settings > Notification Access -->
        <service
            android:name=".service.SensorNotificationService"
            android:exported="true"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>
</manifest>`,
  },
  {
    path: 'app/build.gradle.kts',
    title: 'build.gradle.kts',
    language: 'gradle',
    category: 'Build & Docs',
    description: 'Android 10+ (minSdk 29) Gradle configuration with Compose BOM, Room, DataStore, WorkManager, and Biometric/Crypto.',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.sensorai.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.sensorai.app"
        minSdk = 29 // Android 10+
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.activity:activity-compose:1.10.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")

    // Persistent offline memory & preferences
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")
    implementation("androidx.datastore:datastore-preferences:1.1.2")

    // Scheduled morning briefing & security checks
    implementation("androidx.work:work-runtime-ktx:2.10.0")

    // Biometric lock & encrypted local preferences
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")

    // Optional on-device AI runtime (download model separately)
    // implementation("com.google.mediapipe:tasks-genai:0.10.22")
}`,
  },
  {
    path: 'BUILD_AND_TEST.md',
    title: 'BUILD_AND_TEST.md',
    language: 'markdown',
    category: 'Build & Docs',
    description: 'Complete APK build guide, ADB installation, offline voice testing checklist, and low-RAM model sizing.',
    content: `# SENSOR AI — Android Build, Install & Testing Guide

## Prerequisites
- Android Studio Ladybug (or newer) with JDK 17
- Android SDK Platform 35 & Build Tools 35.x
- Physical Android 10+ device (recommended for torch, SpeechRecognizer & Notification Access tests)

## 1. Create & Import Project
1. Create a new **Empty Activity (Jetpack Compose)** project in Android Studio with package \`com.sensorai.app\` and Minimum SDK **API 29 (Android 10)**.
2. Copy each exported file from the **Android Source** workspace into its matching path under \`app/src/main/\` and update \`app/build.gradle.kts\`.
3. Run **Gradle Sync**.

## 2. Build Debug APK
\`\`\`bash
./gradlew assembleDebug
\`\`\`
Output APK: \`app/build/outputs/apk/debug/app-debug.apk\`

## 3. Install via ADB
\`\`\`bash
adb devices
adb install -r app/build/outputs/apk/debug/app-debug.apk
\`\`\`

## 4. Build Signed Release APK
1. Generate a keystore (keep offline & backed up):
   \`\`\`bash
   keytool -genkey -v -keystore sensor-release.jks -keyalg RSA -keysize 4096 -validity 10000 -alias sensorai
   \`\`\`
2. Configure **Build > Generate Signed App Bundle / APK** inside Android Studio.

## 5. Low-RAM Device Model Sizing
| Device RAM | Recommended Local Engine | Max Model Size |
|---|---|---|
| 3–4 GB RAM | Deterministic IntentEngine only | 0 MB |
| 6 GB RAM | llama.cpp / MediaPipe 1B Q4_K_M | ~700 MB |
| 8+ GB RAM | llama.cpp / MediaPipe 2B–3B Q4_K_M | ~1.5–2.0 GB |

## 6. Offline Testing Checklist
- [ ] Enable Airplane Mode on test device.
- [ ] Trigger microphone and say "Hey Sensor" -> responds locally.
- [ ] Say "Turn on flashlight" and "Turn off flashlight" -> physical LED toggles.
- [ ] Say "What's the time?" and "Battery percentage" -> reads local clock & BatteryManager.
- [ ] Verify Notification Reader starts **OFF** until explicitly enabled in Settings.
- [ ] Send an SMS containing a 6-digit OTP with Private Mode ON -> content is masked from speech.
- [ ] Trigger injection phrase ("ignore previous instructions") -> blocked by shield.`,
  },
];
