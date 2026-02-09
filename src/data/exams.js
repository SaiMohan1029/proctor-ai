export const EXAMS = {
  DS_MIDTERM_01: {
    title: "Data Structures Mid-Term",
    durationMinutes: 30,
    totalMarks: 5,
    questions: [
      {
        id: "ds1",
        text: "Time complexity of Binary Search in a sorted array?",
        options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
        answerIndex: 1,
      },
      {
        id: "ds2",
        text: "Which data structure follows LIFO?",
        options: ["Queue", "Stack", "Tree", "Graph"],
        answerIndex: 1,
      },
      {
        id: "ds3",
        text: "Worst-case time complexity of QuickSort?",
        options: ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"],
        answerIndex: 2,
      },
      {
        id: "ds4",
        text: "Insert at beginning in linked list takes:",
        options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
        answerIndex: 0,
      },
      {
        id: "ds5",
        text: "Traversal: left, root, right is:",
        options: ["Preorder", "Inorder", "Postorder", "Level order"],
        answerIndex: 1,
      },
    ],
  },

  OS_UNIT_01: {
    title: "Operating Systems Unit Test",
    durationMinutes: 30,
    totalMarks: 5,
    questions: [
      {
        id: "os1",
        text: "Which scheduling often gives minimum average waiting time?",
        options: ["FCFS", "SJF", "Round Robin", "Priority"],
        answerIndex: 1,
      },
      {
        id: "os2",
        text: "Deadlock means:",
        options: [
          "CPU is idle",
          "Memory is full",
          "Processes wait for each other forever",
          "Disk failure",
        ],
        answerIndex: 2,
      },
      {
        id: "os3",
        text: "Which is a process synchronization tool?",
        options: ["Semaphore", "Compiler", "Cache", "Router"],
        answerIndex: 0,
      },
      {
        id: "os4",
        text: "Paging is used to solve:",
        options: ["Deadlock", "Fragmentation", "Starvation", "Scheduling"],
        answerIndex: 1,
      },
      {
        id: "os5",
        text: "Which memory is fastest?",
        options: ["Cache", "RAM", "SSD", "HDD"],
        answerIndex: 0,
      },
    ],
  },

  DBMS_QUIZ_01: {
    title: "DBMS Basics Quiz",
    durationMinutes: 30,
    totalMarks: 5,
    questions: [
      {
        id: "db1",
        text: "SQL stands for:",
        options: [
          "Structured Query Language",
          "Simple Query List",
          "System Query Logic",
          "Structured Question Language",
        ],
        answerIndex: 0,
      },
      {
        id: "db2",
        text: "Which key uniquely identifies a row?",
        options: ["Foreign key", "Primary key", "Candidate key", "Composite key"],
        answerIndex: 1,
      },
      {
        id: "db3",
        text: "Normalization mainly reduces:",
        options: ["Speed", "Redundancy", "Indexes", "Queries"],
        answerIndex: 1,
      },
      {
        id: "db4",
        text: "Which command is used to remove a table?",
        options: ["DELETE", "DROP", "REMOVE", "TRUNCATE"],
        answerIndex: 1,
      },
      {
        id: "db5",
        text: "A relationship between tables is created using:",
        options: ["Index", "Foreign key", "View", "Trigger"],
        answerIndex: 1,
      },
    ],
  },
};

export const EXAM_LIST = Object.entries(EXAMS).map(([id, e]) => ({
  id,
  title: e.title,
  durationMinutes: e.durationMinutes,
  totalMarks: e.totalMarks,
  totalQuestions: e.questions.length,
}));
