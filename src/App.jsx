
import React, { useMemo, useState, useEffect } from "react";
import ExcelJS from "exceljs";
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
  FileSpreadsheet,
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

// EMPTY DEFAULT TRACKER FOR NEW USERS
const initialTasks = [];
const initialChallenges = [];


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

// STREAK TRACKER VIEW
const [showStreakPanel, setShowStreakPanel] = useState(false);
const [tasks, setTasks] = useState(initialTasks);
const [challenges, setChallenges] = useState(initialChallenges);

// GOALS STATE
const [goals, setGoals] = useState([]);
const [showGoalForm, setShowGoalForm] = useState(false);
const [goalName, setGoalName] = useState("");
const [goalTargetDate, setGoalTargetDate] = useState("2027-01-01");
const [goalReward, setGoalReward] = useState("");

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
// INDEPENDENT DATE FOR CHALLENGES
const [selectedChallengeDate, setSelectedChallengeDate] = useState(selectedDate);
  const [range, setRange] = useState("7D");
  
  const [customStartDate, setCustomStartDate] = useState("2027-01-01");
  const [customEndDate, setCustomEndDate] = useState("2027-01-07");

  // PROGRESS HISTORY FILTERS
const [progressStartDate, setProgressStartDate] = useState("2027-01-01");
const [progressEndDate, setProgressEndDate] = useState("2027-01-07");
const [showIncompleteChallenges, setShowIncompleteChallenges] = useState(false);
  
 // TASK FORM STATE — keep Tasks functionality unchanged
// TASK FORM STATE
const [newItem, setNewItem] = useState("");
const [newIcon, setNewIcon] = useState("✨");
const [newTaskDate, setNewTaskDate] = useState(selectedDate);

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

if (Array.isArray(data.goals)) {
  setGoals(data.goals);
} else {
  setGoals([]);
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
setGoals([]);
setArchivedTasks([]);
setArchivedChallenges([]);

await setDoc(userDoc, {
  tasks: initialTasks,
  challenges: initialChallenges,
  goals: [],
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
goals,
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
   goals,
  archivedTasks,
  archivedChallenges,
]);


  // SHOW DATE-SPECIFIC TASKS
const items =
  activeTab === "tasks"
    ? tasks.filter(
        (task) => !task.taskDate || task.taskDate === selectedDate
      )
    : challenges;

const setItems = activeTab === "tasks" ? setTasks : setChallenges;

// CURRENT DATE FOR CHALLENGE CHECKBOX RESTRICTION
const todayKey = [
  new Date().getFullYear(),
  String(new Date().getMonth() + 1).padStart(2, "0"),
  String(new Date().getDate()).padStart(2, "0"),
].join("-");

// Seven consecutive dates for Challenge Tracker
const challengeDates = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(`${selectedChallengeDate}T00:00:00`);
  date.setDate(date.getDate() + index);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
});

  const activeSelectedDate =
  activeTab === "tasks" ? selectedDate : selectedChallengeDate;

const completed = items.filter(
  (item) => item.days[activeSelectedDate]
).length;
  const total = items.length;
  const pending = total - completed;
  const rate = total ? Math.round((completed / total) * 100) : 0;

  // STREAK CALCULATION
const streakStats = useMemo(() => {
  const today = new Date();

  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const startDate = new Date(2027, 0, 1);
  const endDate = new Date(2027, 11, 31);

  if (today < startDate) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      totalSuccessfulDays: 0,
      successfulDates: [],
    };
  }

  const lastDate = today > endDate ? endDate : today;
  const successfulDates = [];

  let currentDate = new Date(startDate);

  while (currentDate <= lastDate) {
    const date = [
      currentDate.getFullYear(),
      String(currentDate.getMonth() + 1).padStart(2, "0"),
      String(currentDate.getDate()).padStart(2, "0"),
    ].join("-");

    // Tasks scheduled for this date
    const scheduledTasks = tasks.filter(
      (task) => !task.taskDate || task.taskDate === date
    );

    const completedTasks = scheduledTasks.filter(
      (task) => task.days?.[date] === true
    ).length;

    const taskRequirement =
      scheduledTasks.length > 0 &&
      completedTasks / scheduledTasks.length >= 0.8;

    // Challenges scheduled for this date
    const scheduledChallenges = challenges.filter(
      (challenge) =>
        Object.prototype.hasOwnProperty.call(
          challenge.days || {},
          date
        )
    );

    const challengeRequirement = scheduledChallenges.every(
      (challenge) => challenge.days[date] === true
    );

    if (taskRequirement && challengeRequirement) {
      successfulDates.push(date);
    }

    currentDate.setDate(currentDate.getDate() + 1);
  }

  // BEST STREAK
  let bestStreak = 0;
  let runningStreak = 0;

  successfulDates.forEach((date) => {
    const previousDate = new Date(`${date}T00:00:00`);
    previousDate.setDate(previousDate.getDate() - 1);

    const previousKey = [
      previousDate.getFullYear(),
      String(previousDate.getMonth() + 1).padStart(2, "0"),
      String(previousDate.getDate()).padStart(2, "0"),
    ].join("-");

    runningStreak =
      successfulDates.includes(previousKey)
        ? runningStreak + 1
        : 1;

    bestStreak = Math.max(bestStreak, runningStreak);
  });

  // CURRENT STREAK
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayKey = [
    yesterday.getFullYear(),
    String(yesterday.getMonth() + 1).padStart(2, "0"),
    String(yesterday.getDate()).padStart(2, "0"),
  ].join("-");

  // Today's unfinished progress does not break the streak.
  const streakAnchor = successfulDates.includes(todayKey)
    ? todayKey
    : yesterdayKey;

  let currentStreak = 0;
  let checkDate = new Date(`${streakAnchor}T00:00:00`);

  while (
    successfulDates.includes(
      [
        checkDate.getFullYear(),
        String(checkDate.getMonth() + 1).padStart(2, "0"),
        String(checkDate.getDate()).padStart(2, "0"),
      ].join("-")
    )
  ) {
    currentStreak++;

    checkDate.setDate(checkDate.getDate() - 1);
  }

  return {
    currentStreak,
    bestStreak,
    totalSuccessfulDays: successfulDates.length,
    successfulDates,
  };
}, [tasks, challenges]);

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

  // ADD DATE-SPECIFIC TASKS
const addItem = () => {
  const names = newItem
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);

  if (names.length === 0) {
    alert("Please enter at least one task.");
    return;
  }

  if (!newTaskDate) {
    alert("Please select a date.");
    return;
  }

  const timestamp = Date.now();

  const newTasks = names.map((name, index) => ({
    id: `${timestamp}-${index}`,
    name,
    icon: newIcon || "✨",
    taskDate: newTaskDate,
    days: {},
  }));

  setTasks((current) => [...current, ...newTasks]);

  // Show the selected date's tasks immediately
  setSelectedDate(newTaskDate);

  setNewItem("");
  setNewIcon("✨");
  setNewTaskDate(newTaskDate);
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

// ADD A NEW GOAL
const addGoal = () => {
  if (!goalName.trim()) {
    alert("Please enter your goal.");
    return;
  }

  if (!goalTargetDate) {
    alert("Please select a target date.");
    return;
  }

  const newGoal = {
    id: `goal-${Date.now()}`,
    name: goalName.trim(),
    targetDate: goalTargetDate,
    reward: goalReward.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };

  setGoals((current) => [...current, newGoal]);

  setGoalName("");
  setGoalTargetDate("2027-01-01");
  setGoalReward("");
  setShowGoalForm(false);
};


// TOGGLE GOAL COMPLETION
const toggleGoal = (id) => {
  setGoals((current) =>
    current.map((goal) =>
      goal.id === id
        ? { ...goal, completed: !goal.completed }
        : goal
    )
  );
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




// EXPORT TASK OR CHALLENGE HISTORY TO EXCEL
const exportProgressToExcel = async () => {
  try {
    if (progressStartDate > progressEndDate) {
      alert("The start date cannot be after the end date.");
      return;
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "COMEBACK TRACKER 2027";
    workbook.created = new Date();

    const isTaskExport = activeTab === "tasks";
    const sheetName = isTaskExport ? "Task Progress" : "Challenge Progress";
    const title = isTaskExport
      ? "COMEBACK TRACKER — TASK PROGRESS"
      : "COMEBACK TRACKER — CHALLENGE PROGRESS";

    const sheet = workbook.addWorksheet(sheetName);

    const purple = "6D28D9";
    const darkPurple = "24163D";
    const lightPurple = "F1EAFE";

    const columns = isTaskExport
      ? [
          { header: "Date", key: "date", width: 18 },
          { header: "Task Name", key: "name", width: 35 },
          { header: "Progress Status", key: "progressStatus", width: 20 },
          { header: "Record Status", key: "recordStatus", width: 20 },
        ]
      : [
          { header: "Date", key: "date", width: 18 },
          { header: "Challenge Name", key: "name", width: 30 },
          { header: "Progress Status", key: "progressStatus", width: 20 },
          { header: "Record Status", key: "recordStatus", width: 20 },
          { header: "Start Date", key: "startDate", width: 18 },
          { header: "End Date", key: "endDate", width: 18 },
          { header: "Reward", key: "reward", width: 30 },
        ];

    sheet.columns = columns;

    const lastColumn = isTaskExport ? "D" : "G";

    sheet.mergeCells(`A1:${lastColumn}1`);
    sheet.getCell("A1").value = title;
    sheet.getCell("A1").font = {
      bold: true,
      size: 16,
      color: { argb: "FFFFFFFF" },
    };
    sheet.getCell("A1").fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: darkPurple },
    };
    sheet.getCell("A1").alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    sheet.getRow(1).height = 34;

    sheet.mergeCells(`A2:${lastColumn}2`);
    sheet.getCell("A2").value =
      `Date Range: ${progressStartDate} to ${progressEndDate}`;

    sheet.getCell("A2").font = {
      bold: true,
      color: { argb: purple },
    };

    sheet.addRow([]);
    const header = sheet.addRow(columns.map((column) => column.header));

    header.height = 30;

    header.eachCell((cell) => {
      cell.font = {
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: purple },
      };
      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true,
      };
    });

    let recordCount = 0;

    if (isTaskExport) {
      const allTasks = [...tasks, ...archivedTasks];

      const uniqueTasks = Array.from(
        new Map(allTasks.map((task) => [task.id, task])).values()
      );

      uniqueTasks.forEach((task) => {
        const dates = task.taskDate
          ? [task.taskDate]
          : Object.keys(task.days || {});

        const recordStatus =
          task.archiveStatus === "deleted"
            ? "Deleted"
            : task.archiveStatus === "expired"
            ? "Expired"
            : "Active";

        dates.forEach((date) => {
          if (date < progressStartDate || date > progressEndDate) return;

          const row = sheet.addRow({
            date: new Date(`${date}T00:00:00`),
            name: task.name || "Unnamed Task",
            progressStatus: task.days?.[date] === true
              ? "Completed"
              : "Incompleted",
            recordStatus,
          });

          row.getCell(1).numFmt = "dd mmm yyyy";
          recordCount++;
        });
      });
    } else {
      const allChallenges = [...challenges, ...archivedChallenges];

      const uniqueChallenges = Array.from(
        new Map(
          allChallenges.map((challenge) => [challenge.id, challenge])
        ).values()
      );

      uniqueChallenges.forEach((challenge) => {
        const dates = Object.keys(challenge.days || {}).sort();

        const allDaysCompleted =
          dates.length > 0 &&
          dates.every((date) => challenge.days[date] === true);

        let recordStatus = "Active";

        if (allDaysCompleted) {
          recordStatus = "Completed";
        } else if (challenge.archiveStatus === "deleted") {
          recordStatus = "Deleted";
        } else if (
          challenge.archiveStatus === "expired" ||
          (challenge.endDate && challenge.endDate < todayKey)
        ) {
          recordStatus = "Expired";
        }

        dates.forEach((date) => {
          if (date < progressStartDate || date > progressEndDate) return;

          const row = sheet.addRow({
            date: new Date(`${date}T00:00:00`),
            name: challenge.name || "Unnamed Challenge",
            progressStatus: challenge.days?.[date] === true
              ? "Completed"
              : "Incompleted",
            recordStatus,
            startDate: challenge.startDate
              ? new Date(`${challenge.startDate}T00:00:00`)
              : "",
            endDate: challenge.endDate
              ? new Date(`${challenge.endDate}T00:00:00`)
              : "",
            reward: challenge.reward || "—",
          });

          row.getCell(1).numFmt = "dd mmm yyyy";
          if (challenge.startDate) row.getCell(5).numFmt = "dd mmm yyyy";
          if (challenge.endDate) row.getCell(6).numFmt = "dd mmm yyyy";

          recordCount++;
        });
      });
    }

    if (recordCount === 0) {
      sheet.addRow([
        "",
        `No ${isTaskExport ? "task" : "challenge"} records found`,
      ]);
    }

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber <= 4) return;

      row.height = 25;

      row.eachCell((cell) => {
        cell.border = {
          bottom: {
            style: "thin",
            color: { argb: "FFDDD6E8" },
          },
        };

        cell.alignment = {
          vertical: "middle",
          wrapText: true,
        };

        if (rowNumber % 2 === 0) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: lightPurple },
          };
        }
      });

      const progressCell = row.getCell(3);

      if (progressCell.value === "Completed") {
        progressCell.font = {
          bold: true,
          color: { argb: "FF15803D" },
        };
      } else if (progressCell.value === "Incompleted") {
        progressCell.font = {
          bold: true,
          color: { argb: "FFB45309" },
        };
      }

      const recordCell = row.getCell(4);
      const colors = {
        Active: "FF2563EB",
        Completed: "FF15803D",
        Deleted: "FFDC2626",
        Expired: "FFB45309",
      };

      if (colors[recordCell.value]) {
        recordCell.font = {
          bold: true,
          color: { argb: colors[recordCell.value] },
        };
      }
    });

    sheet.autoFilter = {
      from: "A4",
      to: `${lastColumn}${sheet.rowCount}`,
    };

    sheet.views = [{ state: "frozen", ySplit: 4 }];

    sheet.pageSetup = {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };

    const buffer = await workbook.xlsx.writeBuffer();

    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
      `COMEBACK_${isTaskExport ? "Task" : "Challenge"}_Progress_${progressStartDate}_to_${progressEndDate}.xlsx`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Excel export error:", error);
    alert("Unable to export the Excel file. Please try again.");
  }
};




// REWARD VAULT DATA
const rewardVaultItems = useMemo(() => {
  // CHALLENGE REWARDS
  const allChallenges = [
    ...challenges.map((item) => ({
      ...item,
      type: "challenge",
      archiveStatus: null,
    })),
    ...archivedChallenges.map((item) => ({
      ...item,
      type: "challenge",
    })),
  ];

  const challengeRewards = allChallenges
    .filter((item) => item.reward?.trim())
    .map((challenge) => {
      const scheduledDates = Object.keys(
        challenge.days || {}
      ).sort();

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
    });

  // GOAL REWARDS
  const goalRewards = goals
    .filter((goal) => goal.reward?.trim())
    .map((goal) => ({
      ...goal,
      type: "goal",
      scheduledDates: goal.targetDate
        ? [goal.targetDate]
        : [],
      completedDates:
        goal.completed && goal.targetDate
          ? [goal.targetDate]
          : [],
      totalDays: 1,
      completedDays: goal.completed ? 1 : 0,
      percentage: goal.completed ? 100 : 0,
      status: goal.completed ? "unlocked" : "in_progress",
      archiveStatus: null,
    }));

  return [...challengeRewards, ...goalRewards].sort((a, b) => {
  const order = {
    in_progress: 0,
    unlocked: 1,
    missed: 2,
  };

  const statusDifference =
    order[a.status] - order[b.status];

  if (statusDifference !== 0) {
    return statusDifference;
  }

  const getRewardDate = (item) => {
    if (item.status === "unlocked") {
      return (
        item.rewardCompletedAt ||
        item.archivedAt ||
        item.createdAt ||
        item.startDate ||
        item.targetDate ||
        ""
      );
    }

    return (
      item.createdAt ||
      item.startDate ||
      item.targetDate ||
      item.archivedAt ||
      ""
    );
  };

  return getRewardDate(b).localeCompare(getRewardDate(a));
});
}, [challenges, archivedChallenges, goals]);

 const chartData = useMemo(() => {
  let startDate;
  let numberOfDays;

  if (range === "CUSTOM") {
    startDate = new Date(`${customStartDate}T00:00:00`);
    const endDate = new Date(`${customEndDate}T00:00:00`);

    numberOfDays =
      Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  } else {
    const selected = new Date(
  `${activeTab === "tasks" ? selectedDate : selectedChallengeDate}T00:00:00`
);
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
  selectedChallengeDate,
  range,
  activeTab,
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
  <img
    src="/comeback-logo.png"
    alt="COMEBACK.27"
    className="brand-logo"
  />
</a>

        <div className="topbar-right">
<button
  className={`streak-button ${
    streakStats.currentStreak > 0 ? "streak-active" : "streak-inactive"
  }`}
  onClick={() => setShowStreakPanel((current) => !current)}
  title="View your streak"
>
  <Flame size={19} />
  <span>
    {streakStats.currentStreak} Day
    {streakStats.currentStreak === 1 ? "" : "s"} Streak
  </span>
</button>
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
            <button
  className={activeTab === "goals" ? "active" : ""}
  onClick={() => setActiveTab("goals")}
>
  <Target size={16} /> Goals
</button>
          </div>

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

      {showStreakPanel && (
  <section className="streak-panel">
    <div className="streak-panel-heading">
      <div className="streak-title">
        <Flame
          size={35}
          className={
            streakStats.currentStreak > 0
              ? "streak-fire-active"
              : "streak-fire-inactive"
          }
        />

        <div>
          <h2>Streak Tracker</h2>
          <p>
            {streakStats.currentStreak > 0
              ? "Keep going! Your consistency is building."
              : "Your streak is inactive. Start a new one today!"}
          </p>
        </div>
      </div>

      <button
        className="streak-close-button"
        onClick={() => setShowStreakPanel(false)}
      >
        ×
      </button>
    </div>

    <div className="streak-summary">
      <div>
        <Flame size={23} />
        <strong>{streakStats.currentStreak}</strong>
        <span>Current Streak</span>
      </div>

      <div>
        <Trophy size={23} />
        <strong>{streakStats.bestStreak}</strong>
        <span>Best Streak</span>
      </div>

      <div>
        <CalendarDays size={23} />
        <strong>{streakStats.totalSuccessfulDays}</strong>
        <span>Successful Days</span>
      </div>
    </div>

    <div className="streak-history">
      <h3>Recent Streak History</h3>

      <div className="streak-history-grid">
        {streakStats.successfulDates.slice(-14).map((date) => (
          <div className="streak-history-day" key={date}>
            <Flame size={19} />
            <span>
              {new Date(`${date}T00:00:00`).toLocaleDateString(
                "en-IN",
                { day: "numeric", month: "short" }
              )}
            </span>
          </div>
        ))}
      </div>

      {streakStats.successfulDates.length === 0 && (
        <p className="streak-empty">
          Your successful days will appear here.
        </p>
      )}
    </div>

    <div className="streak-rules">
      Complete at least <strong>80% of your tasks</strong> and
      <strong> all scheduled challenges</strong> each day to maintain your streak.
    </div>
  </section>
)}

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
              <span className="reward-challenge-label">
  {item.type === "goal" ? "GOAL REWARD" : "CHALLENGE REWARD"}
</span>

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
             <span>
  {item.type === "goal" ? "Goal completion" : "Challenge progress"}
</span>
              <strong>{item.percentage}%</strong>
            </div>

            <div className="reward-progress-track">
              <div
                className="reward-progress-fill"
                style={{ width: `${item.percentage}%` }}
              />
            </div>

            <div className="reward-days-info">
  {item.type === "goal"
    ? (item.completed ? "Goal completed!" : "Goal not completed yet")
    : `${item.completedDays} of ${item.totalDays} days completed`}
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
              {item.type === "goal"
  ? item.status === "unlocked"
    ? "🎉 Goal achieved! You earned your reward!"
    : "Keep working towards your goal. Your reward is waiting!"
  : item.status === "unlocked"
  ? "🎉 Reward unlocked! You earned it. Keep rising!"
  : item.status === "missed"
  ? "Better luck next time! Your next comeback starts now."
  : "Keep going! Complete every scheduled day to unlock your reward."}
            </div>
          </article>
        ))}
      </div>
    )}
  </section>
)}
{activeTab === "goals" ? (
  <section className="goals-section">

    <div className="goals-header">
      <div>
        <h2>My Goals</h2>
      </div>

      {!showGoalForm && (
        <button
          className="add-button goal-add-button"
          onClick={() => setShowGoalForm(true)}
        >
          <Plus size={17} /> Add Goal
        </button>
      )}
    </div>

    {showGoalForm && (
      <form
        className="goal-form"
        onSubmit={(e) => {
          e.preventDefault();
          addGoal();
        }}
      >
        <h3>Create New Goal</h3>

        <label>What do you want to achieve?</label>

        <input
          type="text"
          placeholder="e.g. Crack JEE Advanced"
          value={goalName}
          onChange={(e) => setGoalName(e.target.value)}
          required
        />

        <label>Target Completion Date</label>

        <input
          type="date"
          min="2027-01-01"
          max="2027-12-31"
          value={goalTargetDate}
          onChange={(e) => setGoalTargetDate(e.target.value)}
          required
        />

        <label>Your Reward (Optional)</label>

<input
  type="text"
  placeholder="e.g. Buy a new laptop"
  value={goalReward}
  onChange={(e) => setGoalReward(e.target.value)}
/>

        <div className="goal-form-actions">
          <button
            type="button"
            className="challenge-cancel-button"
            onClick={() => {
  setShowGoalForm(false);
  setGoalName("");
  setGoalReward("");
}}
          >
            Cancel
          </button>

          <button type="submit" className="add-button">
            <Plus size={17} /> Create Goal
          </button>
        </div>
      </form>
    )}

    <div className="goals-list">

      {goals.length === 0 ? (
        <div className="goals-empty-state">
          <Target size={42} />
          <h3>No goals added yet</h3>
          <p>Add your first goal and start working towards it.</p>
        </div>
      ) : (
        goals.map((goal) => (
          <article
            className={`goal-card ${goal.completed ? "goal-completed" : ""}`}
            key={goal.id}
          >
            <label className="goal-checkbox">
              <input
                type="checkbox"
                checked={goal.completed}
                onChange={() => toggleGoal(goal.id)}
              />

              <span className="goal-checkmark">
                {goal.completed && <Check size={15} />}
              </span>
            </label>

            <div className="goal-card-content">
              <h3>{goal.name}</h3>

              <span className="goal-target-date">
                <CalendarDays size={14} />
                Target: {new Date(
                  `${goal.targetDate}T00:00:00`
                ).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            <span className={`goal-status ${
              goal.completed ? "completed" : "pending"
            }`}>
              {goal.completed ? "COMPLETED" : "IN PROGRESS"}
            </span>
          </article>
        ))
      )}

    </div>
  </section>
) : (  
    <div
  className={`dashboard-layout ${
    activeTab === "challenges" ? "challenge-layout" : ""
  }`}
>

  
        <section className="tracker-section">
          <div className="tracker-header">
            <div>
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
  value={
    activeTab === "tasks"
      ? selectedDate
      : selectedChallengeDate
  }
  onChange={(e) => {
    if (activeTab === "tasks") {
      setSelectedDate(e.target.value);
    } else {
      setSelectedChallengeDate(e.target.value);
    }
  }}
/>
          </label>

          <div className="tracker-body">
            <div className="tracker-description">
              <div>
                <h3>
                  {activeTab === "tasks"
                    ? ""
                    : ""}
                </h3>
              </div>
              <span className="date-label">
  {new Date(`${activeSelectedDate}T00:00:00`)
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
    })
    .replace(" ", ", ")}
</span>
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
  disabled={selectedDate !== todayKey}
  onClick={() => toggleDay(item.id)}
  title={
    selectedDate === todayKey
      ? "Mark today's task"
      : "You can only complete tasks on the current date"
  }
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

      

      {challenges.map((item) => (
  <React.Fragment key={item.id}>
    <div
      className="item-name"
      style={{ gridColumn: "1" }}
    >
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
          disabled={
            date !== todayKey ||
            !Object.prototype.hasOwnProperty.call(item.days || {}, date)
          }
          onClick={() => toggleChallengeDay(item.id, date)}
          title={
            date === todayKey
              ? "Mark today's challenge"
              : "You can only complete challenges on their scheduled current date"
          }
        >
          {item.days[date] && <Check size={17} />}
        </button>
      </div>
    ))}

    <div
      style={{
        gridColumn: "9",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <button
        className="delete-button"
        onClick={() => deleteItem(item.id)}
      >
        <Trash2 size={16} />
      </button>
    </div>
  </React.Fragment>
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
      aria-label="Task emoji"
    />

    <input
      className="new-item-input"
      placeholder="Enter tasks separated by commas..."
      value={newItem}
      onChange={(e) => setNewItem(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && addItem()}
    />

    <input
      className="new-item-input"
      type="date"
      min="2027-01-01"
      max="2027-12-31"
      value={newTaskDate}
      onChange={(e) => setNewTaskDate(e.target.value)}
      aria-label="Select task date"
    />

    <button className="add-button" onClick={addItem}>
      <Plus size={17} /> Add Tasks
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
            <h2>Daily Overview</h2>

            <div className="overview-date">
              <CalendarDays size={16} />
              <input
  type="date"
  min="2027-01-01"
  max="2027-12-31"
  value={
    activeTab === "tasks"
      ? selectedDate
      : selectedChallengeDate
  }
  onChange={(e) => {
    if (activeTab === "tasks") {
      setSelectedDate(e.target.value);
    } else {
      setSelectedChallengeDate(e.target.value);
    }
  }}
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
</div>
          </section>
        </div>
      </div>
)}
{activeTab !== "goals" && (
      <section className="chart-card full-width-progress">
     
        <div className="chart-heading">
          <div>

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

      )}

      {activeTab !== "goals" && (
  <>
    {/* PROGRESS HISTORY */}
    <section className="history-section">
        
<div className="history-heading">
  <div>
    <h2>
      {activeTab === "tasks"
        ? "Task Progress History"
        : "Challenge Progress History"}
    </h2>
  </div>

  <button
  type="button"
  className="history-export-button"
  onClick={exportProgressToExcel}
  title="Export progress history to Excel"
  aria-label="Export progress history to Excel"
>
  <FileSpreadsheet size={21} />
</button>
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
 </>
)}
      <footer className="footer">
        <span>COMEBACK TRACKER <b>© 2027</b></span>
        <span>BUILT FOR THE NEXT VERSION OF YOU <ArrowUpRight size={14} /></span>
      </footer>
    </main>
  );
}
