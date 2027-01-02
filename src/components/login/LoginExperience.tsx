"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  DEFAULT_CHARACTER_ID,
  isCharacterId,
  loadStoredCharacter,
  saveStoredCharacter,
  type CharacterId,
} from "@/lib/login/characters";
import {
  FESTIVALS,
  festivalForDate,
  isFestivalId,
  type FestivalId,
} from "@/lib/login/festivals";
import { resolveSceneLook } from "@/lib/login/scene-theme";
import {
  fetchLiveWeather,
  greetingForTime,
  isTimeOfDay,
  isWeatherCondition,
  readWeatherCache,
  sampleTemperatureFor,
  seasonForDate,
  timeOfDayForHour,
  weatherBubbleMessage,
  weatherLabel,
  weatherSubtitle,
  writeWeatherCache,
  type Hemisphere,
  type Season,
  type TimeOfDay,
  type WeatherCondition,
} from "@/lib/login/weather";
import { LoginPanel } from "./LoginPanel";
import { LoginScene } from "./LoginScene";

const ERROR_MESSAGES: Record<string, string> = {
  email_not_allowed:
    "That Google account isn't allowed to access Worklog. Use an approved, verified email.",
  email_not_verified:
    "Your Google email isn't verified. Verify it with Google and try again.",
  access_denied: "Google sign-in was cancelled or denied.",
  state_mismatch: "Your sign-in session expired. Please try again.",
  state_not_found: "Your sign-in session expired. Please try again.",
  please_restart_the_process: "Your sign-in session expired. Please try again.",
  invalid_callback_request: "Sign-in could not be completed. Please try again.",
};

const GAME_MESSAGE_MS = 3600;

interface LoginExperienceProps {
  errorCode: string | null;
  googleConfigured: boolean;
  openMeteoApiKey: string | null;
  logoUrl: string | null;
}

interface LiveState {
  status: "loading" | "live" | "fallback";
  condition: WeatherCondition;
  temperature: number | null;
  hemisphere: Hemisphere;
}

const INITIAL_LIVE: LiveState = {
  status: "loading",
  condition: "clear",
  temperature: null,
  hemisphere: "north",
};

export function LoginExperience({
  errorCode,
  googleConfigured,
  openMeteoApiKey,
  logoUrl,
}: LoginExperienceProps) {
  const [now, setNow] = useState<Date | null>(null);
  const [manualWeather, setManualWeather] = useState<WeatherCondition | null>(
    null
  );
  const [manualFestival, setManualFestival] = useState<
    FestivalId | "none" | null
  >(null);
  const [manualTime, setManualTime] = useState<TimeOfDay | null>(null);
  const [live, setLive] = useState<LiveState>(INITIAL_LIVE);
  const [character, setCharacter] = useState<CharacterId>(DEFAULT_CHARACTER_ID);
  const [testOpen, setTestOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [santaActive, setSantaActive] = useState(false);
  const [gameMessage, setGameMessage] = useState<string | null>(null);

  const gameMessageTimer = useRef<number | null>(null);

  const clearGameMessageTimer = useCallback(() => {
    if (gameMessageTimer.current !== null) {
      window.clearTimeout(gameMessageTimer.current);
      gameMessageTimer.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (gameMessageTimer.current !== null) {
        window.clearTimeout(gameMessageTimer.current);
      }
    };
  }, []);

  /* Local clock + optional URL overrides (?weather=rain&festival=diwali&time=night). */
  useEffect(() => {
    setNow(new Date());
    const params = new URLSearchParams(window.location.search);

    const weatherParam = params.get("weather");
    if (weatherParam && isWeatherCondition(weatherParam)) {
      setManualWeather(weatherParam);
    }

    const festivalParam = params.get("festival");
    if (festivalParam === "none") {
      setManualFestival("none");
    } else if (festivalParam && isFestivalId(festivalParam)) {
      setManualFestival(festivalParam);
    }

    const timeParam = params.get("time");
    if (timeParam && isTimeOfDay(timeParam)) {
      setManualTime(timeParam);
    }

    const characterParam = params.get("character");
    if (isCharacterId(characterParam)) {
      setCharacter(characterParam);
    } else {
      setCharacter(loadStoredCharacter());
    }
  }, []);

  /* Live weather: session cache → browser geolocation → Open-Meteo → fallback. */
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const cached = readWeatherCache();
    if (cached) {
      setLive({
        status: "live",
        condition: cached.condition,
        temperature: cached.temperature,
        hemisphere: cached.latitude < 0 ? "south" : "north",
      });
      return;
    }

    const useFallback = () => {
      if (cancelled) return;
      setLive({
        status: "fallback",
        condition: "clear",
        temperature: null,
        hemisphere: "north",
      });
    };

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      useFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (cancelled) return;
        const { latitude, longitude } = position.coords;
        const hemisphere: Hemisphere = latitude < 0 ? "south" : "north";

        fetchLiveWeather(
          latitude,
          longitude,
          openMeteoApiKey,
          controller.signal
        )
          .then((data) => {
            if (cancelled) return;
            setLive({
              status: "live",
              condition: data.condition,
              temperature: data.temperature,
              hemisphere,
            });
            writeWeatherCache({
              ...data,
              latitude,
              longitude,
              fetchedAt: Date.now(),
            });
          })
          .catch(() => {
            if (cancelled) return;
            setLive({
              status: "fallback",
              condition: "clear",
              temperature: null,
              hemisphere,
            });
          });
      },
      () => {
        // Permission denied, unavailable or timed out.
        useFallback();
      },
      {
        enableHighAccuracy: false,
        timeout: 7000,
        maximumAge: 10 * 60 * 1000,
      }
    );

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [openMeteoApiKey]);

  /* Close the test panel with Escape. */
  useEffect(() => {
    if (!testOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTestOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [testOpen]);

  const mounted = now !== null;
  const hour = now ? now.getHours() : 12;
  const autoTime: TimeOfDay = timeOfDayForHour(hour);
  const timeOfDay: TimeOfDay = manualTime ?? autoTime;

  const autoFestival: FestivalId | null = now ? festivalForDate(now) : null;
  const activeFestivalId: FestivalId | null =
    manualFestival === "none" ? null : (manualFestival ?? autoFestival);
  const festival = activeFestivalId ? FESTIVALS[activeFestivalId] : null;

  const weather: WeatherCondition = manualWeather ?? live.condition;
  const temperature =
    manualWeather !== null
      ? sampleTemperatureFor(manualWeather)
      : live.temperature;
  const season: Season = (mounted && now ? seasonForDate(now, live.hemisphere) : "winter") as Season;

  const look = useMemo(
    () => resolveSceneLook({ festival, timeOfDay, season, weather }),
    [festival, timeOfDay, season, weather]
  );

  const weatherText =
    temperature !== null
      ? `${weatherLabel(weather)} · ${temperature}°C`
      : weatherLabel(weather);

  const sourceLabel =
    manualWeather !== null
      ? "Preview weather"
      : live.status === "live"
        ? "Live · Open-Meteo"
        : live.status === "loading"
          ? "Locating…"
          : "Fallback · clear sky";

  const hasOverrides =
    manualWeather !== null || manualFestival !== null || manualTime !== null;

  const greeting = festival ? festival.greeting : greetingForTime(timeOfDay);
  const subtitle = weatherSubtitle(weather, timeOfDay);

  const bubbleMessage = pending
    ? "One sec — signing you in with Google! I'll cover my eyes while you type."
    : santaActive
      ? "Ho Ho Ho! Santa's here — you built all four snowmen!"
      : gameMessage
        ? gameMessage
        : festival
          ? festival.bubble
          : weatherBubbleMessage(weather, timeOfDay);

  const serverError = errorCode
    ? (ERROR_MESSAGES[errorCode] ??
      "Sign-in failed. Please try again with an approved Google account.")
    : null;
  const errorMessage = clientError ?? serverError;

  const handleGoogleSignIn = async () => {
    if (pending) return;
    if (!googleConfigured) {
      // TEMP: Google sign-in isn't configured, so open the site instead.
      window.location.assign("/");
      return;
    }
    setPending(true);
    setClientError(null);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/login",
      });
      if (error) {
        setClientError("Couldn't start Google sign-in. Please try again.");
        setPending(false);
      }
    } catch {
      setClientError("Couldn't start Google sign-in. Please try again.");
      setPending(false);
    }
  };

  const handleStacked = useCallback(
    (count: number) => {
      clearGameMessageTimer();
      if (count >= 4) {
        setGameMessage(null);
        return;
      }
      setGameMessage(
        `Snowman ${count} of 4 stacked! Roll again to build the next one.`
      );
      gameMessageTimer.current = window.setTimeout(() => {
        gameMessageTimer.current = null;
        setGameMessage(null);
      }, GAME_MESSAGE_MS);
    },
    [clearGameMessageTimer]
  );

  const handleSantaCalled = useCallback(() => {
    clearGameMessageTimer();
    setGameMessage(null);
    setSantaActive(true);
  }, [clearGameMessageTimer]);

  const handleResetGame = useCallback(() => {
    clearGameMessageTimer();
    setGameMessage(null);
    setSantaActive(false);
  }, [clearGameMessageTimer]);

  const handleWeatherChange = useCallback(
    (next: WeatherCondition | null) => setManualWeather(next),
    []
  );
  const handleFestivalChange = useCallback(
    (next: FestivalId | "none" | null) => setManualFestival(next),
    []
  );
  const handleTimeChange = useCallback(
    (next: TimeOfDay | null) => setManualTime(next),
    []
  );
  const handleResetOverrides = useCallback(() => {
    setManualWeather(null);
    setManualFestival(null);
    setManualTime(null);
  }, []);
  const handleCharacterChange = useCallback((next: CharacterId) => {
    setCharacter(next);
    saveStoredCharacter(next);
  }, []);

  return (
    <main className="lg-login">
      <div className="lg-stage">
        <LoginScene
          mounted={mounted}
          timeOfDay={timeOfDay}
          weather={weather}
          weatherText={weatherText}
          season={season}
          festival={festival}
          look={look}
          greeting={greeting}
          subtitle={subtitle}
          bubbleMessage={bubbleMessage}
          character={character}
          onCharacterChange={handleCharacterChange}
          signingIn={pending}
          celebrating={santaActive}
          testOpen={testOpen}
          onToggleTest={() => setTestOpen((open) => !open)}
          onCloseTest={() => setTestOpen(false)}
          manualWeather={manualWeather}
          onWeatherChange={handleWeatherChange}
          manualFestival={manualFestival}
          onFestivalChange={handleFestivalChange}
          autoFestival={autoFestival}
          manualTime={manualTime}
          onTimeChange={handleTimeChange}
          sourceLabel={sourceLabel}
          hasOverrides={hasOverrides}
          onResetOverrides={handleResetOverrides}
          onStacked={handleStacked}
          onSantaCalled={handleSantaCalled}
          onResetGame={handleResetGame}
        />
      </div>

      <LoginPanel
        errorMessage={errorMessage}
        pending={pending}
        onGoogleSignIn={handleGoogleSignIn}
        logoUrl={logoUrl}
      />
    </main>
  );
}
