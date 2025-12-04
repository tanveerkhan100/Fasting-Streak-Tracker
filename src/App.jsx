import React, { useState, useMemo } from "react";
import "./App.css";

export default function FastingStreakTracker() {
  const [targetHours, setTargetHours] = useState("16");
  const [entryDate, setEntryDate] = useState(
    () => new Date().toISOString().slice(0, 10) // today
  );
  const [fastedHours, setFastedHours] = useState("");
  const [outcome, setOutcome] = useState("met"); // met | close | missed
  const [difficulty, setDifficulty] = useState("ok"); // easy | ok | hard
  const [note, setNote] = useState("");

  const [entries, setEntries] = useState([]);
  const [error, setError] = useState("");

  const inputBase =
    "w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm";

  const handleAddEntry = (e) => {
    e.preventDefault();
    setError("");

    if (!entryDate) {
      setError("Please pick a date.");
      return;
    }

    const targetNum = Number(targetHours);
    if (!targetNum || targetNum < 8 || targetNum > 36) {
      setError("Please choose a realistic daily fasting goal between 8 and 36 hours.");
      return;
    }

    let hoursNum = null;
    if (fastedHours !== "") {
      hoursNum = Number(fastedHours);
      if (Number.isNaN(hoursNum) || hoursNum < 0 || hoursNum > 72) {
        setError("Please enter fasting hours between 0 and 72.");
        return;
      }
    }

    const normalizedOutcome = outcome; // already mapped from select

    // Check if date already exists – replace it instead of duplicating
    setEntries((prev) => {
      const filtered = prev.filter((e) => e.date !== entryDate);
      const newEntry = {
        id: entryDate, // simple id by date
        date: entryDate,
        fastedHours: hoursNum,
        outcome: normalizedOutcome,
        difficulty,
        note: note.trim(),
        createdAt: new Date().toISOString(),
      };
      return [...filtered, newEntry].sort((a, b) => (a.date > b.date ? 1 : -1));
    });

    setNote("");
  };

  // ----- STATS / STREAK LOGIC -----

  const stats = useMemo(() => {
    if (entries.length === 0) {
      return null;
    }

    const targetNum = Number(targetHours) || 16;

    let total = entries.length;
    let met = 0;
    let close = 0;
    let missed = 0;

    let currentStreak = 0;
    let bestStreak = 0;

    let currentRun = 0;

    let totalDifficulty = 0;
    let difficultyCount = 0;

    entries.forEach((entry, index) => {
      if (entry.outcome === "met") met++;
      else if (entry.outcome === "close") close++;
      else missed++;

      // streak: met or close counts as "kept the habit"
      const isSuccess = entry.outcome === "met" || entry.outcome === "close";

      if (isSuccess) {
        currentRun += 1;
      } else {
        if (currentRun > bestStreak) bestStreak = currentRun;
        currentRun = 0;
      }

      // difficulty scoring
      let d = 1;
      if (entry.difficulty === "easy") d = 0;
      else if (entry.difficulty === "ok") d = 1;
      else if (entry.difficulty === "hard") d = 2;
      totalDifficulty += d;
      difficultyCount += 1;

      // at last entry, update bestStreak
      if (index === entries.length - 1) {
        if (currentRun > bestStreak) bestStreak = currentRun;
        currentStreak = isSuccess ? currentRun : 0;
      }
    });

    const adherence = total > 0 ? (met / total) * 100 : 0;
    const avgDifficulty =
      difficultyCount > 0 ? totalDifficulty / difficultyCount : 1;

    // zone classification
    let zone;
    if (total < 3) {
      zone = {
        level: "gettingStarted",
        label: "Getting Started",
        description:
          "You’re just starting to log fasts. Right now the goal is simply noticing patterns, not being perfect.",
      };
    } else if (adherence >= 70 && avgDifficulty <= 1.2) {
      zone = {
        level: "steady",
        label: "Steady Streak",
        description:
          "You’re keeping your fasting habit going on most days without extreme struggle.",
      };
    } else if (adherence >= 50) {
      zone = {
        level: "mixed",
        label: "Mixed but Moving",
        description:
          "Some days go as planned, some don’t. That’s very normal—and a sign your plan might need small tweaks, not all-or-nothing thinking.",
      };
    } else {
      zone = {
        level: "highFriction",
        label: "High-Friction Pattern",
        description:
          "Your log shows more missed days than hit ones, or fasts feeling quite hard. It might be time to soften the plan or get extra support.",
      };
    }

    // very rough interpretation
    let interpretation = "";
    switch (zone.level) {
      case "gettingStarted":
        interpretation =
          "Give yourself a few weeks of honest logging before judging your pattern. Consistency in tracking is the first win.";
        break;
      case "steady":
        interpretation =
          "Your streak suggests that your current fasting target is mostly realistic. The key is to keep it flexible around life events and energy.";
        break;
      case "mixed":
        interpretation =
          "You’re in the ‘human zone’—some wins, some misses. Using this tracker to notice when fasts go better (sleep, stress, social context) can help fine-tune your plan.";
        break;
      case "highFriction":
        interpretation =
          "The pattern looks pretty demanding on you. It may be more helpful to shorten the fasting goal, reduce streak pressure, or focus on gentle nutrition habits instead.";
        break;
      default:
        break;
    }

    return {
      total,
      met,
      close,
      missed,
      adherence: Math.round(adherence),
      currentStreak,
      bestStreak,
      avgDifficulty,
      zone,
      interpretation,
    };
  }, [entries, targetHours]);

  const badgeClass = (level) => {
    switch (level) {
      case "steady":
        return "bg-emerald-100 text-emerald-700";
      case "mixed":
        return "bg-yellow-100 text-yellow-700";
      case "highFriction":
        return "bg-red-100 text-red-700";
      case "gettingStarted":
      default:
        return "bg-blue-100 text-blue-700";
    }
  };

  const buildTips = () => {
    if (!stats) return [];
    const { zone, currentStreak, bestStreak, adherence, avgDifficulty } = stats;
    const tips = [];

    // Target sizing
    const targetNum = Number(targetHours) || 16;
    if (targetNum >= 18 && adherence < 70) {
      tips.push(
        "If you rarely hit your current target, try shrinking your default fast (for example from 18 to 14–16 hours) and see if consistency improves."
      );
    } else if (targetNum <= 12 && adherence isNaN) {
      // no-op; just an example of logic, but let's keep it simpler
    }

    if (zone.level === "gettingStarted") {
      tips.push(
        "Aim to log 7–10 days in a row (whatever the outcome) so you have enough data to see real patterns."
      );
    }

    if (avgDifficulty >= 1.5) {
      tips.push(
        "Fast difficulty often shows up when sleep, stress, or meal quality are off. It might help to improve those first rather than pushing for longer windows."
      );
    }

    if (currentStreak >= 3) {
      tips.push(
        "Protect your current streak with flexible rules: it’s okay to have ‘light fast’ days instead of all-or-nothing success or failure."
      );
    }

    if (stats.missed >= stats.met) {
      tips.push(
        "If you’re missing more fasts than you hit, consider defining a ‘minimum effective’ fast (like 10–12 hours overnight) that still counts as a win."
      );
    }

    const general = [
      "Streaks are just information, not a verdict on your willpower.",
      "Life events, illness, travel, and stress will break streaks sometimes—that doesn’t mean you’re back at zero in terms of skills or progress.",
      "This tracker is educational only. It does not replace medical advice or diagnose any condition. If fasting feels obsessive, distressing, or worsens your relationship with food, please talk with a qualified professional.",
    ];

    if (tips.length === 0 && stats.zone.level === "steady") {
      tips.push(
        "Since your streak looks steady, focus on keeping the routine gentle and sustainable rather than trying to ‘game’ the numbers."
      );
    }

    return [...tips, ...general];
  };

  const tips = buildTips();

  // Reverse entries for display (most recent first)
  const displayedEntries = [...entries].sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0
  );

  const outcomeLabel = (o) =>
    o === "met" ? "Met goal" : o === "close" ? "Came close" : "Missed / changed";

  const difficultyDot = (d) => {
    if (d === "easy") return "●○○";
    if (d === "ok") return "●●○";
    return "●●●";
  };

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center py-10 px-4">
      <div className="w-full max-w-md h-fit bg-white shadow-md rounded-xl p-6">
        <h2 className="text-2xl font-semibold text-center mb-2">
          Fasting Streak Tracker
        </h2>
        <p className="text-gray-500 text-sm text-center mb-5">
          Log your fasting days, see your streaks, and get gentle feedback on
          how consistent your current goal feels. Informational only and{" "}
          <span className="font-semibold">not</span> medical advice.
        </p>

        {/* FORM */}
        <form onSubmit={handleAddEntry} className="space-y-4">
          {/* Target hours */}
          <div className="space-y-1">
            <label className="text-sm font-medium block">
              Default fasting goal (hours)
            </label>
            <input
              className={inputBase}
              type="number"
              min={8}
              max={36}
              value={targetHours}
              onChange={(e) => setTargetHours(e.target.value)}
            />
            <p className="text-[11px] text-gray-400">
              This is the target you&apos;re loosely aiming for (e.g. 14, 16, 18).
            </p>
          </div>

          {/* Date + hours */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium block">Date</label>
              <input
                className={inputBase}
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium block">
                Hours fasted (optional)
              </label>
              <input
                className={inputBase}
                type="number"
                placeholder="e.g. 15"
                value={fastedHours}
                onChange={(e) => setFastedHours(e.target.value)}
              />
            </div>
          </div>

          {/* Outcome + difficulty */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium block">
                How did today go?
              </label>
              <select
                className={inputBase}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
              >
                <option value="met">Met or exceeded my goal</option>
                <option value="close">Came close enough</option>
                <option value="missed">Didn&apos;t fast / changed plan</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium block">
                How hard did it feel?
              </label>
              <select
                className={inputBase}
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="easy">Easy / light</option>
                <option value="ok">OK / manageable</option>
                <option value="hard">Hard / draining</option>
              </select>
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1">
            <label className="text-sm font-medium block">
              Optional note (sleep, stress, social, etc.)
            </label>
            <textarea
              className={`${inputBase} min-h-[60px] resize-none`}
              placeholder="e.g. Poor sleep, social dinner, high stress day…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg text-sm transition"
          >
            Save Day to Streak
          </button>
        </form>

        {/* ERROR */}
        {error && (
          <p className="mt-4 bg-red-100 text-red-600 p-3 rounded-lg text-sm">
            {error}
          </p>
        )}

        {/* STATS */}
        {stats && (
          <div className="bg-gray-50 p-4 rounded-lg shadow-inner mt-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-medium">Your Streak Snapshot</h3>
              <span
                className={`px-2 py-1 rounded-full text-xs font-semibold ${badgeClass(
                  stats.zone.level
                )}`}
              >
                {stats.zone.label}
              </span>
            </div>

            <p className="text-xs text-gray-500 mb-3">
              Total days logged:{" "}
              <span className="font-semibold">{stats.total}</span> • Adherence
              (met goal):{" "}
              <span className="font-semibold">{stats.adherence}%</span>
            </p>

            <div className="grid grid-cols-3 gap-3 text-sm mb-3">
              <div className="bg-white rounded-lg border border-gray-200 p-2 text-center">
                <p className="text-[11px] text-gray-400 uppercase mb-1">
                  Current streak
                </p>
                <p className="text-base font-semibold">
                  {stats.currentStreak} day
                  {stats.currentStreak === 1 ? "" : "s"}
                </p>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-2 text-center">
                <p className="text-[11px] text-gray-400 uppercase mb-1">
                  Best streak
                </p>
                <p className="text-base font-semibold">
                  {stats.bestStreak} day
                  {stats.bestStreak === 1 ? "" : "s"}
                </p>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-2 text-center">
                <p className="text-[11px] text-gray-400 uppercase mb-1">
                  Days met / close / missed
                </p>
                <p className="text-xs font-medium">
                  {stats.met} / {stats.close} / {stats.missed}
                </p>
              </div>
            </div>

            <p className="text-sm text-gray-700 mb-1">
              {stats.zone.description}
            </p>
            <p className="text-sm text-gray-700 mb-3">{stats.interpretation}</p>

            {tips.length > 0 && (
              <>
                <h4 className="text-sm font-semibold mb-1">
                  Gentle ideas to keep in mind:
                </h4>
                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                  {tips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </>
            )}

            <hr className="my-3" />

            <p className="text-[11px] text-gray-400">
              This tracker doesn’t know your health history, medications, or
              whether fasting is appropriate for you. It&apos;s for reflection
              only, not medical guidance. If fasting or streaks feel obsessive,
              distressing, or worsen your relationship with food, please speak
              with a qualified health professional.
            </p>
          </div>
        )}

        {/* LOG LIST */}
        {displayedEntries.length > 0 && (
          <div className="mt-6">
            <h4 className="text-sm font-semibold mb-2">
              Recent fast log (most recent first)
            </h4>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {displayedEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="border border-gray-200 rounded-lg p-2 text-xs flex justify-between items-start bg-white"
                >
                  <div className="flex-1 pr-2">
                    <p className="font-semibold text-gray-800">
                      {entry.date}
                    </p>
                    <p className="text-gray-600">
                      Outcome: {outcomeLabel(entry.outcome)} • Difficulty:{" "}
                      <span className="font-mono">
                        {difficultyDot(entry.difficulty)}
                      </span>
                    </p>
                    {entry.fastedHours != null && (
                      <p className="text-gray-600">
                        Fasted ~{entry.fastedHours}h (goal {targetHours}h)
                      </p>
                    )}
                    {entry.note && (
                      <p className="text-gray-500 mt-1 italic">
                        “{entry.note}”
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
