
import { useMemo, useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import Auth from "./Auth";
import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Flame,
  LogOut,
  Plus,
  Settings2,
  Target,
  Trophy,
  Trash2,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./App.css";

const initialTasks = [
  { id: 1, name: "Deep Work Session", icon: "🧠", days: {} },
  { id: 2, name: "JEE Preparation", icon: "📚", days: {} },
  { id: 3, name: "Exercise", icon: "🏋️", days: {} },
  { id: 4, name: "Content Creation", icon: "🎬", days: {} },
];

const initialChallenges = [
  { id: 1, name: "No Procrastination", icon: "⚡", days: {} },
  { id: 2, name: "Wake Up Early", icon: "🌅", days: {} },
  { id: 3, name: "No Unnecessary Scrolling", icon: "📵", days: {} },
];



const dateKey = (date) => date.toISOString().slice(0, 10);

// CHECK WHETHER EVERY SCHEDULED CHALLENGE DAY IS COMPLETED
const isChallengeCompleted = (challenge) => {
  const scheduledDates = Object.keys(challenge.days || {});

  return (
    scheduledDates.length > 0 &&
    scheduledDates.every((date) => challenge.days[date] === true)
  );
};

export default function App() {
    const [user, setUser] = useState(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  
  
  const [activeTab, setActiveTab] = useState("tasks");
  // REWARD VAULT VIEW
const [showRewardVault, setShowRewardVault] = useState(false);
const [tasks, setTasks] = useState(initialTasks);
const [challenges, setChallenges] = useState(initialChallenges);

// ARCHIVED RECORDS — deleted and expired items
const [archivedTasks, setArchivedTasks] = useState([]);
const [archivedChallenges, setArchivedChallenges] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
const [dataError, setDataError] = useState("");
const [loadedUserId, setLoadedUserId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => {
  const today = new Date();
  const year = today.getFullYear();

  if (year < 2027) return "2027-01-01";
  if (year > 2027) return "2027-12-31";

  return [
    year,
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
});
  const [range, setRange] = useState("7D");
  
  const [customStartDate, setCustomStartDate] = useState("2027-01-01");
  const [customEndDate, setCustomEndDate] = useState("2027-01-07");

  // PROGRESS HISTORY FILTERS
const [progressStartDate, setProgressStartDate] = useState("2027-01-01");
const [progressEndDate, setProgressEndDate] = useState("2027-01-07");
const [showIncompleteChallenges, setShowIncompleteChallenges] = useState(false);
  
 // TASK FORM STATE — keep Tasks functionality unchanged
const [newItem, setNewItem] = useState("");
const [newIcon, setNewIcon] = useState("✨");

// CHALLENGE FORM STATE
const [showChallengeForm, setShowChallengeForm] = useState(false);
const [challengeName, setChallengeName] = useState("");
const [challengeStartDate, setChallengeStartDate] = useState("2027-01-01");
const [challengeEndDate, setChallengeEndDate] = useState("2027-01-07");
const [challengeReward, setChallengeReward] = useState("");
  // LOAD USER DATA FROM FIRESTORE
useEffect(() => {
  if (!user) {
    setDataLoaded(false);
    return;
  }

  let active = true;

  const loadData = async () => {
    try {
     setDataError("");
setDataLoaded(false);
setLoadedUserId(null);

      const userDoc = doc(
        db,
        "users",
        user.uid,
        "trackerData",
        "main"
      );

      const snapshot = await getDoc(userDoc);

      if (!active) return;

      if (snapshot.exists()) {
        const data = snapshot.data();

        if (Array.isArray(data.tasks)) {
  setTasks(data.tasks);
}

if (Array.isArray(data.challenges)) {
  setChallenges(data.challenges);
}

if (Array.isArray(data.archivedTasks)) {
  setArchivedTasks(data.archivedTasks);
} else {
  setArchivedTasks([]);
}

if (Array.isArray(data.archivedChallenges)) {
  setArchivedChallenges(data.archivedChallenges);
} else {
  setArchivedChallenges([]);
}
     } else {
  // Start a completely fresh tracker for a new account
  setTasks(initialTasks);
setChallenges(initialChallenges);
setArchivedTasks([]);
setArchivedChallenges([]);

await setDoc(userDoc, {
  tasks: initialTasks,
  challenges: initialChallenges,
  archivedTasks: [],
  archivedChallenges: [],
  createdAt: new Date().toISOString(),
});
}

 if (active) {
  setLoadedUserId(user.uid);
  setDataLoaded(true);
}
    } catch (error) {
      console.error("Firestore loading error:", error);

      if (active) {
        setDataError("Unable to load your tracker data. Please refresh.");
      }
    }
  };

  loadData();

  return () => {
    active = false;
  };
}, [user]);


// AUTOMATICALLY SAVE USER DATA TO FIRESTORE
useEffect(() => {
  if (!user || !dataLoaded || loadedUserId !== user.uid) return;

  const saveData = async () => {
    try {
      const userDoc = doc(
        db,
        "users",
        user.uid,
        "trackerData",
        "main"
      );

      await setDoc(
        userDoc,
        {
  tasks,
  challenges,
  archivedTasks,
  archivedChallenges,
  updatedAt: new Date().toISOString(),
},
        { merge: true }
      );

      console.log("Tracker data saved successfully!");
    } catch (error) {
      console.error("Firestore saving error:", error);
      setDataError("Unable to save your progress. Please try again.");
    }
  };

  const timer = setTimeout(saveData, 500);

  return () => clearTimeout(timer);
}, [
  user,
  dataLoaded,
  loadedUserId,
  tasks,
  challenges,
  archivedTasks,
  archivedChallenges,
]);


  const items = activeTab === "tasks" ? tasks : challenges;
  const setItems = activeTab === "tasks" ? setTasks : setChallenges;

  // Seven consecutive dates for Challenge Tracker
const challengeDates = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(`${selectedDate}T00:00:00`);
  date.setDate(date.getDate() + index);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
});

  const completed = items.filter((item) => item.days[selectedDate]).length;
  const total = items.length;
  const pending = total - completed;
  const rate = total ? Math.round((completed / total) * 100) : 0;

  const toggleDay = (id) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              days: {
                ...item.days,
                [selectedDate]: !item.days[selectedDate],
              },
            }
          : item
      )
    );
  };
  const toggleChallengeDay = (id, date) => {
  setChallenges((current) =>
    current.map((item) =>
      item.id === id
        ? {
            ...item,
            days: {
              ...item.days,
              [date]: !item.days[date],
            },
          }
        : item
    )
  );
};

// AUTOMATICALLY UNLOCK REWARDS AT 100% COMPLETION
useEffect(() => {
  if (!dataLoaded) return;

  setChallenges((current) => {
    let changed = false;

    const updatedChallenges = current.map((challenge) => {
      if (
        challenge.reward?.trim() &&
        isChallengeCompleted(challenge) &&
        challenge.rewardStatus !== "unlocked"
      ) {
        changed = true;

        return {
          ...challenge,
          rewardStatus: "unlocked",
          rewardCompletedAt: new Date().toISOString(),
        };
      }

      return challenge;
    });

    return changed ? updatedChallenges : current;
  });
}, [challenges, dataLoaded]);

// AUTOMATICALLY ARCHIVE EXPIRED CHALLENGES
useEffect(() => {
  if (!dataLoaded) return;

  const today = new Date();
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const expiredChallenges = challenges.filter(
    
    (item) => item.endDate && item.endDate < todayKey
  );
  

  if (expiredChallenges.length === 0) return;

  const archivedAt = new Date().toISOString();

  setArchivedChallenges((current) => [
  ...current,
  ...expiredChallenges.map((item) => {
    const rewardEarned =
      item.rewardStatus === "unlocked" ||
      isChallengeCompleted(item);

    return {
      ...item,
      rewardStatus: rewardEarned ? "unlocked" : "missed",
      rewardCompletedAt: rewardEarned
        ? item.rewardCompletedAt || archivedAt
        : null,
      archiveStatus: "expired",
      archivedAt,
    };
  }),
]);

  const expiredIds = new Set(
    expiredChallenges.map((item) => item.id)
  );

  setChallenges((current) =>
    current.filter((item) => !expiredIds.has(item.id))
  );
}, [dataLoaded, challenges]);

  const addItem = () => {
    const names = newItem
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name.length > 0);

    if (names.length === 0) return;

    setItems((current) => [
      ...current,
      ...names.map((name, index) => ({
        id: `${Date.now()}-${index}`,
        name,
        icon: newIcon || "✨",
        days: {},
      })),
    ]);

    setNewItem("");
    setNewIcon("✨");
  };

  // ADD A NEW CHALLENGE
const addChallenge = () => {
  if (!challengeName.trim()) {
    alert("Please enter a challenge name.");
    return;
  }

  if (!challengeStartDate || !challengeEndDate) {
    alert("Please select both start and end dates.");
    return;
  }

  if (challengeEndDate < challengeStartDate) {
    alert("End date cannot be before start date.");
    return;
  }

  const start = new Date(`${challengeStartDate}T00:00:00`);
  const end = new Date(`${challengeEndDate}T00:00:00`);

  const days = {};
  const current = new Date(start);

  while (current <= end) {
    const date = [
      current.getFullYear(),
      String(current.getMonth() + 1).padStart(2, "0"),
      String(current.getDate()).padStart(2, "0"),
    ].join("-");

    days[date] = false;
    current.setDate(current.getDate() + 1);
  }

  const newChallenge = {
    id: `challenge-${Date.now()}`,
    name: challengeName.trim(),
    icon: "🎯",
    startDate: challengeStartDate,
    endDate: challengeEndDate,
    reward: challengeReward.trim(),
    days,
  };

  setChallenges((current) => [...current, newChallenge]);

  setChallengeName("");
  setChallengeReward("");
  setChallengeStartDate("2027-01-01");
  setChallengeEndDate("2027-01-07");
  setShowChallengeForm(false);
};

  // ARCHIVE DELETED TASKS OR CHALLENGES
const deleteItem = (id) => {
  const archivedAt = new Date().toISOString();

  if (activeTab === "tasks") {
    const itemToArchive = tasks.find((item) => item.id === id);

    if (!itemToArchive) return;

    setArchivedTasks((current) => [
      ...current,
      {
        ...itemToArchive,
        archiveStatus: "deleted",
        archivedAt,
      },
    ]);

    setTasks((current) =>
      current.filter((item) => item.id !== id)
    );
  } else {
    const itemToArchive = challenges.find((item) => item.id === id);

if (!itemToArchive) return;

const rewardEarned =
  itemToArchive.rewardStatus === "unlocked" ||
  isChallengeCompleted(itemToArchive);

setArchivedChallenges((current) => [
  ...current,
  {
    ...itemToArchive,
    rewardStatus: rewardEarned ? "unlocked" : "missed",
    rewardCompletedAt: rewardEarned
      ? itemToArchive.rewardCompletedAt || archivedAt
      : null,
    archiveStatus: "deleted",
    archivedAt,
  },
]);

setChallenges((current) =>
  current.filter((item) => item.id !== id)
);
  }
};

  
const daysTracked = useMemo(() => {
  const all = [...tasks, ...challenges];

  const dates = new Set(
    all.flatMap((item) =>
      Object.keys(item.days).filter((day) => item.days[day])
    )
  );

  return dates.size;
}, [tasks, challenges]);

// TASK PROGRESS HISTORY
const taskProgressHistory = useMemo(() => {
  const allTasks = archivedTasks;
  const history = [];

  allTasks.forEach((task) => {
    Object.entries(task.days || {}).forEach(([date, completed]) => {
      if (
        completed &&
        date >= progressStartDate &&
        date <= progressEndDate
      ) {
        history.push({
          id: `${task.id}-${date}`,
          name: task.name,
          icon: task.icon,
          date,
          status: archivedTasks.some(
            (archived) => archived.id === task.id
          )
            ? "Archived"
            : "Active",
        });
      }
    });
  });

  return history.sort((a, b) => b.date.localeCompare(a.date));
}, [
  tasks,
  archivedTasks,
  progressStartDate,
  progressEndDate,
]);

// CHALLENGE PROGRESS HISTORY
const challengeProgressHistory = useMemo(() => {
  const allChallenges = archivedChallenges;

  return allChallenges
    .filter((challenge) => {
      const completedDays = Object.entries(challenge.days || {}).filter(
        ([date, completed]) =>
          completed &&
          date >= progressStartDate &&
          date <= progressEndDate
      );

      return (
        completedDays.length > 0 ||
        (
          showIncompleteChallenges &&
          challenge.archiveStatus
        )
      );
    })
    .map((challenge) => {
      const completedDays = Object.entries(challenge.days || {})
        .filter(
          ([date, completed]) =>
            completed &&
            date >= progressStartDate &&
            date <= progressEndDate
        )
        .map(([date]) => date);

      return {
        ...challenge,
        completedDays,
        completionCount: completedDays.length,
      };
    })
    .sort((a, b) => {
      const dateA = a.endDate || a.archivedAt || "";
      const dateB = b.endDate || b.archivedAt || "";
      return dateB.localeCompare(dateA);
    });
}, [
  challenges,
  archivedChallenges,
  progressStartDate,
  progressEndDate,
  showIncompleteChallenges,
]);

// REWARD VAULT DATA
const rewardVaultItems = useMemo(() => {
  const allChallenges = [
    ...challenges.map((item) => ({
      ...item,
      archiveStatus: null,
    })),
    ...archivedChallenges,
  ];

  return allChallenges
    .filter((challenge) => challenge.reward?.trim())
    .map((challenge) => {
      const scheduledDates = Object.keys(challenge.days || {}).sort();

      const completedDates = scheduledDates.filter(
        (date) => challenge.days[date] === true
      );

      const totalDays = scheduledDates.length;
      const completedDays = completedDates.length;

      const percentage = totalDays
        ? Math.round((completedDays / totalDays) * 100)
        : 0;

      let status = "in_progress";

      if (
        challenge.rewardStatus === "unlocked" ||
        (totalDays > 0 && percentage === 100)
      ) {
        status = "unlocked";
      } else if (challenge.archiveStatus) {
        status = "missed";
      }

      return {
        ...challenge,
        scheduledDates,
        completedDates,
        totalDays,
        completedDays,
        percentage,
        status,
      };
    })
    .sort((a, b) => {
      const order = {
        unlocked: 0,
        in_progress: 1,
        missed: 2,
      };

      return order[a.status] - order[b.status];
    });
}, [challenges, archivedChallenges]);

 const chartData = useMemo(() => {
  let startDate;
  let numberOfDays;

  if (range === "CUSTOM") {
    startDate = new Date(`${customStartDate}T00:00:00`);
    const endDate = new Date(`${customEndDate}T00:00:00`);

    numberOfDays =
      Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  } else {
    const selected = new Date(`${selectedDate}T00:00:00`);
    const year = selected.getFullYear();
    const month = selected.getMonth();
    const day = selected.getDate();

    if (range === "7D") {
      const startDay = Math.floor((day - 1) / 7) * 7 + 1;
      startDate = new Date(year, month, startDay);
      numberOfDays = Math.min(
        7,
        new Date(year, month + 1, 0).getDate() - startDay + 1
      );

    } else if (range === "30D") {
      startDate = new Date(year, month, 1);
      numberOfDays = new Date(year, month + 1, 0).getDate();

    } else if (range === "90D") {
      const quarterStartMonth = Math.floor(month / 3) * 3;
      startDate = new Date(year, quarterStartMonth, 1);
      numberOfDays = Math.round(
        (new Date(year, quarterStartMonth + 3, 1) - startDate) /
          (1000 * 60 * 60 * 24)
      );

    } else {
      startDate = new Date(year, 0, 1);
      numberOfDays =
        (new Date(year + 1, 0, 1) - startDate) /
        (1000 * 60 * 60 * 24);
    }
  }

  if (numberOfDays <= 0 || !Number.isFinite(numberOfDays)) {
    return [];
  }

  return Array.from({ length: numberOfDays }, (_, index) => {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + index);

    const date = [
      currentDate.getFullYear(),
      String(currentDate.getMonth() + 1).padStart(2, "0"),
      String(currentDate.getDate()).padStart(2, "0"),
    ].join("-");

    const tasksCompleted = tasks.filter(
      (item) => item.days[date]
    ).length;

    const challengesCompleted = challenges.filter(
      (item) => item.days[date]
    ).length;

    return {
      day: currentDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      tasks: tasks.length
        ? Math.round((tasksCompleted / tasks.length) * 100)
        : 0,
      challenges: challenges.length
        ? Math.round((challengesCompleted / challenges.length) * 100)
        : 0,
    };
  });
}, [
  tasks,
  challenges,
  selectedDate,
  range,
  customStartDate,
  customEndDate,
]);
  
  
  if (user === undefined) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0d0b16",
          color: "white",
        }}
      >
        Loading COMEBACK TRACKER...
      </div>
    );
  }

  // Show login/signup when logged out
  if (!user) {
    return <Auth />;
  }

  // Wait until the correct user's data loads
  if (!dataLoaded || loadedUserId !== user.uid) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0d0b16",
          color: "white",
        }}
      >
        {dataError || "Loading your personal tracker..."}
      </div>
    );
  }

  return (
    <main className={`app-shell ${showRewardVault ? "reward-vault-open" : ""}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-mark"><Zap size={20} /></span>
          <span>COMEBACK<span className="brand-light">.27</span></span>
        </a>

        <div className="topbar-right">
          <span className="year-pill"><span /> 2027 EDITION</span>

          <div className="tab-switch header-tabs">
            <button
              className={activeTab === "tasks" ? "active" : ""}
              onClick={() => setActiveTab("tasks")}
            >
              <Target size={16} /> Tasks
            </button>

            <button
              className={activeTab === "challenges" ? "active" : ""}
              onClick={() => setActiveTab("challenges")}
            >
              <Flame size={16} /> Challenges
            </button>
          </div>

          <button className="icon-button" aria-label="Settings">
  <Settings2 size={19} />
</button>

<button
  className={`icon-button reward-vault-button ${
    showRewardVault ? "active" : ""
  }`}
  aria-label="Reward Vault"
  title="Reward Vault"
  onClick={() => setShowRewardVault((current) => !current)}
>
  <Trophy size={19} />
  {rewardVaultItems.filter((item) => item.status === "unlocked").length > 0 && (
    <span className="reward-count">
      {rewardVaultItems.filter((item) => item.status === "unlocked").length}
    </span>
  )}
</button>

<button
  className="icon-button"
  aria-label="Logout"
  title="Logout"
  onClick={async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to logout. Please try again.");
    }
  }}
>
  <LogOut size={19} />
</button>
        </div>
      </header>

{showRewardVault && (
  <section className="reward-vault-section">
    <div className="reward-vault-heading">
      <div>
        <div className="section-eyebrow">YOUR ACHIEVEMENTS</div>
        <h1>
          <Trophy size={27} />
          Reward Vault
        </h1>
        <p>Your hard work deserves a reward. Keep your promises to yourself.</p>
      </div>

      <button
        className="reward-back-button"
        onClick={() => setShowRewardVault(false)}
      >
        <ArrowDownToLine size={16} />
        Back to Tracker
      </button>
    </div>

    <div className="reward-vault-summary">
      <div>
        <span>UNLOCKED REWARDS</span>
        <strong>
          {rewardVaultItems.filter((item) => item.status === "unlocked").length}
        </strong>
      </div>

      <div>
        <span>IN PROGRESS</span>
        <strong>
          {rewardVaultItems.filter((item) => item.status === "in_progress").length}
        </strong>
      </div>

      <div>
        <span>NOT ACHIEVED</span>
        <strong>
          {rewardVaultItems.filter((item) => item.status === "missed").length}
        </strong>
      </div>
    </div>

    {rewardVaultItems.length === 0 ? (
      <div className="reward-empty-state">
        <Trophy size={42} />
        <h2>Your vault is waiting!</h2>
        <p>
          Add a reward when creating a challenge. It will appear here
          automatically.
        </p>
      </div>
    ) : (
      <div className="reward-vault-grid">
        {rewardVaultItems.map((item, index) => (
          <article
            className={`reward-card reward-${item.status}`}
            key={item.id || `${item.name || "challenge"}-${index}`}
          >
            <div className="reward-card-top">
              <span className="reward-challenge-label">CHALLENGE REWARD</span>

              <span className={`reward-status ${item.status}`}>
                {item.status === "unlocked"
                  ? "UNLOCKED"
                  : item.status === "missed"
                  ? "NOT ACHIEVED"
                  : "IN PROGRESS"}
              </span>
            </div>

            <h2>{item.name || item.title || "Challenge"}</h2>

            <div className="reward-prize">
              <Trophy size={23} />
              <div>
                <span>YOUR REWARD</span>
                <strong>{item.reward}</strong>
              </div>
            </div>

            <div className="reward-progress-info">
              <span>Challenge progress</span>
              <strong>{item.percentage}%</strong>
            </div>

            <div className="reward-progress-track">
              <div
                className="reward-progress-fill"
                style={{ width: `${item.percentage}%` }}
              />
            </div>

            <div className="reward-days-info">
              {item.completedDays} of {item.totalDays} days completed
            </div>

            <div className="reward-day-grid">
              {item.scheduledDates.map((date) => {
                const completed = item.completedDates.includes(date);

                return (
                  <div
                    className={`reward-day ${completed ? "completed" : "pending"}`}
                    key={date}
                    title={date}
                  >
                    {completed ? <Check size={15} /> : "○"}
                    <span>
                      {new Date(`${date}T00:00:00`).toLocaleDateString(
                        "en-IN",
                        { day: "numeric", month: "short" }
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="reward-message">
              {item.status === "unlocked"
                ? "🎉 Reward unlocked! You earned it. Keep rising!"
                : item.status === "missed"
                ? "Better luck next time! Your next comeback starts now."
                : "Keep going! Complete every scheduled day to unlock this reward."}
            </div>
          </article>
        ))}
      </div>
    )}
  </section>
)}
      
     <div
  className={`dashboard-layout ${
    activeTab === "challenges" ? "challenge-layout" : ""
  }`}
>
        <section className="tracker-section">
          <div className="tracker-header">
            <div>
              <div className="section-kicker">STAY CONSISTENT</div>
              <h2>
  {activeTab === "tasks" ? "Daily Tracker" : "Challenge Tracker"}
</h2>
            </div>
          </div>

          <label className="date-select">
            <CalendarDays size={17} />
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </label>

          <div className="tracker-body">
            <div className="tracker-description">
              <div>
                <h3>
                  {activeTab === "tasks"
                    ? "Your daily tasks"
                    : "Your daily challenges"}
                </h3>
                <p>Small actions. Massive results.</p>
              </div>
              <span className="date-label">{selectedDate}</span>
            </div>

            {activeTab === "tasks" ? (
  <div className="tracker-table">
    <div className="table-head">
      <span>ITEM</span>
      <span>STATUS</span>
      <span>ACTION</span>
    </div>

    {items.map((item) => (
      <div className="tracker-row" key={item.id}>
        <div className="item-name">
          <span className="item-icon">{item.icon}</span>
          <span>{item.name}</span>
        </div>

        <div>
          <button
            className={`check-button ${
              item.days[selectedDate] ? "checked" : ""
            }`}
            onClick={() => toggleDay(item.id)}
          >
            {item.days[selectedDate] && <Check size={17} />}
          </button>
        </div>

        <button
          className="delete-button"
          onClick={() => deleteItem(item.id)}
        >
          <Trash2 size={16} />
        </button>
      </div>
    ))}

    {items.length === 0 && (
      <div className="empty-state">
        Add your first item below.
      </div>
    )}
  </div>
) : (
  <div
    className="tracker-table challenge-grid"
    style={{ overflowX: "auto" }}
  >
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(150px, 1fr) repeat(7, 55px) 45px",
        minWidth: "580px",
        alignItems: "center",
        gap: "8px",
        padding: "12px",
      }}
    >
      <strong>CHALLENGE</strong>

      {challengeDates.map((date) => (
        <strong
          key={date}
          style={{
            textAlign: "center",
            fontSize: "11px",
            color: "#a78bfa",
          }}
        >
          {new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          })}
        </strong>
      ))}

      <strong>ACTION</strong>

      {challenges.map((item) => (
        <>
          <div className="item-name" key={`name-${item.id}`}>
            <span className="item-icon">{item.icon}</span>
            <span>{item.name}</span>
          </div>

          {challengeDates.map((date) => (
            <div
              key={`${item.id}-${date}`}
              style={{
                display: "flex",
                justifyContent: "center",
              }}
            >
              <button
                className={`check-button ${
                  item.days[date] ? "checked" : ""
                }`}
                onClick={() => toggleChallengeDay(item.id, date)}
              >
                {item.days[date] && <Check size={17} />}
              </button>
            </div>
          ))}

          <button
            className="delete-button"
            onClick={() => deleteItem(item.id)}
          >
            <Trash2 size={16} />
          </button>
        </>
      ))}
    </div>

    {challenges.length === 0 && (
      <div className="empty-state">
        Add your first challenge below.
      </div>
    )}
  </div>
)}
            {activeTab === "tasks" ? (
  <div className="add-item">
    <input
      className="emoji-input"
      value={newIcon}
      onChange={(e) => setNewIcon(e.target.value)}
      maxLength={4}
      aria-label="Item emoji"
    />

    <input
      className="new-item-input"
      placeholder="Enter items separated by commas..."
      value={newItem}
      onChange={(e) => setNewItem(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && addItem()}
    />

    <button className="add-button" onClick={addItem}>
      <Plus size={17} /> Add
    </button>
  </div>
) : (
  <div className="challenge-actions">
    {!showChallengeForm ? (
      <button
        className="add-button challenge-add-button"
        onClick={() => setShowChallengeForm(true)}
      >
        <Plus size={17} /> Add Challenge
      </button>
    ) : (
      <form
        className="challenge-form"
        onSubmit={(e) => {
          e.preventDefault();
          addChallenge();
        }}
      >
        <h3>Create New Challenge</h3>

        <label>Challenge Name</label>
        <input
          type="text"
          placeholder="e.g. No Procrastination"
          value={challengeName}
          onChange={(e) => setChallengeName(e.target.value)}
          required
        />

        <div className="challenge-date-fields">
          <div>
            <label>From Date</label>
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={challengeStartDate}
              onChange={(e) => {
                setChallengeStartDate(e.target.value);

                if (e.target.value > challengeEndDate) {
                  setChallengeEndDate(e.target.value);
                }
              }}
              required
            />
          </div>

          <div>
            <label>To Date</label>
            <input
              type="date"
              min={challengeStartDate}
              max="2027-12-31"
              value={challengeEndDate}
              onChange={(e) => setChallengeEndDate(e.target.value)}
              required
            />
          </div>
        </div>

        <label>Reward After Completion</label>
        <input
          type="text"
          placeholder="What will you reward yourself with?"
          value={challengeReward}
          onChange={(e) => setChallengeReward(e.target.value)}
        />

        <div className="challenge-form-actions">
          <button
            type="button"
            className="challenge-cancel-button"
            onClick={() => setShowChallengeForm(false)}
          >
            Cancel
          </button>

          <button type="submit" className="add-button">
            <Plus size={17} /> Create Challenge
          </button>
        </div>
      </form>
    )}
  </div>
)}
          </div>
        </section>

        <div className="overview-column">
          <section className="overview-panel">
            <div className="section-kicker">YOUR JOURNEY</div>
            <h2>Daily Overview</h2>

            <div className="overview-date">
              <CalendarDays size={16} />
              <input
                type="date"
                min="2027-01-01"
                max="2027-12-31"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <div className="overview-ring">
              <div
                className="progress-ring"
                style={{ "--progress": `${rate * 3.6}deg` }}
              >
                <div>
                  <strong>{rate}%</strong>
                  <small>COMPLETED</small>
                </div>
              </div>
            </div>

            <div className="overview-stats">
              <div className="overview-stat">
                <Check size={17} />
                <strong>{completed}</strong>
                <span>Completed</span>
              </div>

              <div className="overview-stat">
                <Activity size={17} />
                <strong>{pending}</strong>
                <span>Pending</span>
              </div>

              <div className="overview-stat">
                <Target size={17} />
                <strong>{total}</strong>
                <span>Total Items</span>
              </div>

              <div className="overview-stat">
                <CalendarDays size={17} />
                <strong>{daysTracked}</strong>
                <span>Days Tracked</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="chart-card full-width-progress">
        <div className="chart-heading">
          <div>
            <div className="section-kicker">YOUR PERFORMANCE</div>
            <h2>{activeTab === "tasks" ? "Task Progress" : "Challenge Progress"}</h2>
          </div>

         <div className="chart-controls">
  <select
    value={range}
    onChange={(e) => setRange(e.target.value)}
  >
    <option value="7D">7D</option>
    <option value="30D">30D</option>
    <option value="90D">90D</option>
    <option value="1Y">1Y</option>
    <option value="CUSTOM">Custom</option>
  </select>
   </div>

  {range === "CUSTOM" && (
  <div className="custom-date-controls">
    <input
      type="date"
      value={customStartDate}
      min="2027-01-01"
      max="2027-12-31"
      onChange={(e) => {
        setCustomStartDate(e.target.value);
      }}
    />

    <span>TO</span>

    <input
      type="date"
      value={customEndDate}
      min={customStartDate}
      max="2027-12-31"
      onChange={(e) => {
        setCustomEndDate(e.target.value);
      }}
    />
  </div>
)}
        </div>

        <div className="chart-legend">
          <span>
            <i className="legend-purple" />
            {activeTab === "tasks" ? "Tasks completed" : "Challenges completed"}
          </span>
         
        </div>

        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            {activeTab === "tasks" ? (
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="purpleFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke="#292638" vertical={false} />
                <XAxis
  dataKey="day"
  stroke="#77718a"
  tickLine={false}
  axisLine={false}
  interval={0}
  angle={-45}
  textAnchor="end"
  height={65}
  tick={{ fontSize: 10 }}
/>
               <YAxis
  stroke="#77718a"
  tickLine={false}
  axisLine={false}
  domain={[0, 100]}
  ticks={[0, 20, 40, 60, 80, 100]}
  tickFormatter={(value) => `${value}%`}
/>

               <Tooltip
  formatter={(value) => `${value}%`}
  contentStyle={{
    background: "#171522",
    border: "1px solid #42305d",
    borderRadius: 10,
  }}
/>

                <Area
                  type="monotone"
                  dataKey="tasks"
                  stroke="#b66cff"
                  strokeWidth={3}
                  fill="url(#purpleFill)"
                />
              </AreaChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid stroke="#292638" vertical={false} />
              <XAxis
  dataKey="day"
  stroke="#77718a"
  tickLine={false}
  axisLine={false}
  interval={0}
  angle={-45}
  textAnchor="end"
  height={65}
  tick={{ fontSize: 10 }}
/>
                <YAxis
  stroke="#77718a"
  tickLine={false}
  axisLine={false}
  domain={[0, 100]}
  ticks={[0, 20, 40, 60, 80, 100]}
  tickFormatter={(value) => `${value}%`}
/>

                <Tooltip
  formatter={(value) => `${value}%`}
  contentStyle={{
    background: "#171522",
    border: "1px solid #42305d",
    borderRadius: 10,
  }}
/>

                <Bar
                  dataKey="challenges"
                  fill="#a855f7"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
                </div>
      </section>

      {/* PROGRESS HISTORY */}
      <section className="history-section">
        <div className="history-heading">
          <div>
            <div className="section-kicker">YOUR RECORD</div>
            <h2>
              {activeTab === "tasks"
                ? "Task Progress History"
                : "Challenge Progress History"}
            </h2>
            <p>Every effort counts. Your history stays preserved.</p>
          </div>
        </div>

        {/* CUSTOM DATE FILTER */}
        <div className="history-filters">
          <div className="history-date-field">
            <label>FROM DATE</label>
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={progressStartDate}
              onChange={(e) => setProgressStartDate(e.target.value)}
            />
          </div>

          <div className="history-date-field">
            <label>TO DATE</label>
            <input
              type="date"
              min={progressStartDate}
              max="2027-12-31"
              value={progressEndDate}
              onChange={(e) => setProgressEndDate(e.target.value)}
            />
          </div>
        </div>

        {activeTab === "tasks" ? (
          <div className="history-list">
            <div className="history-summary">
              <span>Completed task entries</span>
              <strong>{taskProgressHistory.length}</strong>
            </div>

            {taskProgressHistory.length > 0 ? (
              taskProgressHistory.map((entry) => (
                <div className="history-row" key={entry.id}>
                  <div className="history-item-info">
                    <span className="history-item-icon">
                      {entry.icon}
                    </span>

                    <div>
                      <strong>{entry.name}</strong>
                      <small>
                        {new Date(
                          `${entry.date}T00:00:00`
                        ).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </small>
                    </div>
                  </div>

                  <div className="history-status-group">
                    <span className="history-completed">
                      <Check size={13} /> Completed
                    </span>

                    {entry.status === "Archived" && (
                      <span className="history-archived">
                        Archived
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="history-empty">
                <CalendarDays size={25} />
                <strong>No completed tasks found</strong>
                <span>Try selecting another date range.</span>
              </div>
            )}
          </div>
        ) : (
          <div className="history-list">
            <div className="history-filter-option">
              <label>
                <input
                  type="checkbox"
                  checked={showIncompleteChallenges}
                  onChange={(e) =>
                    setShowIncompleteChallenges(e.target.checked)
                  }
                />
                Include deleted / expired incomplete challenges
              </label>
            </div>

            <div className="history-summary">
              <span>Challenge records</span>
              <strong>{challengeProgressHistory.length}</strong>
            </div>

            {challengeProgressHistory.length > 0 ? (
              challengeProgressHistory.map((challenge) => {
                const totalDays = Object.keys(
                  challenge.days || {}
                ).length;

                const isCompleted =
                  totalDays > 0 &&
                  challenge.completionCount === totalDays;

                return (
                  <div
                    className="history-challenge-card"
                    key={challenge.id}
                  >
                    <div className="history-challenge-top">
                      <div className="history-item-info">
                        <span className="history-item-icon">
                          {challenge.icon}
                        </span>

                        <div>
                          <strong>{challenge.name}</strong>
                          <small>
                            {challenge.startDate || "Date not set"}
                            {challenge.endDate
                              ? ` — ${challenge.endDate}`
                              : ""}
                          </small>
                        </div>
                      </div>

                      <span
                        className={
                          isCompleted
                            ? "history-completed"
                            : "history-incomplete"
                        }
                      >
                        {isCompleted ? "Completed" : "Incomplete"}
                      </span>
                    </div>

                    <div className="history-challenge-details">
                      <span>
                        Progress: {challenge.completionCount} / {totalDays} days
                      </span>

                      {challenge.reward && (
                        <span>
                          <Trophy size={14} />
                          Reward: {challenge.reward}
                        </span>
                      )}

                      {challenge.archiveStatus && (
                        <span className="history-archived">
                          {challenge.archiveStatus === "expired"
                            ? "Expired"
                            : "Deleted"}
                        </span>
                      )}
                    </div>

                    <div className="history-completion-dates">
                      <strong>Completed dates:</strong>

                      {challenge.completedDays.length > 0 ? (
                        <div className="history-date-tags">
                          {challenge.completedDays.map((date) => (
                            <span key={date}>
                              {new Date(
                                `${date}T00:00:00`
                              ).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <small>No completed days recorded.</small>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="history-empty">
                <Trophy size={25} />
                <strong>No challenge records found</strong>
                <span>
                  Completed challenges will appear here. Enable the filter
                  to include deleted or expired incomplete challenges.
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      <footer className="footer">
        <span>COMEBACK TRACKER <b>© 2027</b></span>
        <span>BUILT FOR THE NEXT VERSION OF YOU <ArrowUpRight size={14} /></span>
      </footer>
    </main>
  );
}
