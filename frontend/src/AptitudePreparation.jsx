
import { useEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase";

const questionBank = {
  "Quantitative Aptitude": [
    {
      question: "A number is increased by 20% and becomes 120. What was the original number?",
      options: ["90", "100", "110", "115"],
      answer: "100",
      explanation: "Original number = 120 / 1.20 = 100."
    },
    {
      question: "What is 25% of 240?",
      options: ["40", "50", "60", "80"],
      answer: "60",
      explanation: "25% of 240 = 240 × 25 / 100 = 60."
    },
    {
      question: "A car travels 150 km in 3 hours. What is its average speed?",
      options: ["40 km/h", "45 km/h", "50 km/h", "60 km/h"],
      answer: "50 km/h",
      explanation: "Speed = Distance / Time = 150 / 3 = 50 km/h."
    },
    {
      question: "The average of 10, 20, 30, 40 and 50 is:",
      options: ["25", "30", "35", "40"],
      answer: "30",
      explanation: "Average = 150 / 5 = 30."
    },
    {
      question: "A product costs ₹800 and has a 10% discount. What is its selling price?",
      options: ["₹700", "₹720", "₹740", "₹760"],
      answer: "₹720",
      explanation: "Discount = 80. Selling price = 800 - 80 = ₹720."
    }
  ],

  "Logical Reasoning": [
    {
      question: "Find the next number: 2, 4, 8, 16, ?",
      options: ["20", "24", "30", "32"],
      answer: "32",
      explanation: "Each number is multiplied by 2."
    },
    {
      question: "Find the odd one out.",
      options: ["Apple", "Mango", "Carrot", "Banana"],
      answer: "Carrot",
      explanation: "Carrot is a vegetable; the others are fruits."
    },
    {
      question: "If CAT is coded as DBU, how is DOG coded?",
      options: ["EPH", "EOG", "FPH", "DPH"],
      answer: "EPH",
      explanation: "Each letter is shifted forward by one position."
    },
    {
      question: "Complete the series: 3, 6, 11, 18, 27, ?",
      options: ["36", "38", "40", "42"],
      answer: "38",
      explanation: "The differences are 3, 5, 7, 9, then 11."
    },
    {
      question: "All roses are flowers. Which statement must be true?",
      options: [
        "All flowers are roses",
        "All roses are flowers",
        "No roses are flowers",
        "All flowers are red"
      ],
      answer: "All roses are flowers",
      explanation: "This statement directly follows the given information."
    }
  ],

  "Verbal Ability": [
    {
      question: "Choose the synonym of 'Abundant'.",
      options: ["Rare", "Plentiful", "Limited", "Empty"],
      answer: "Plentiful",
      explanation: "Abundant means existing in large quantities."
    },
    {
      question: "Choose the antonym of 'Expand'.",
      options: ["Increase", "Grow", "Contract", "Extend"],
      answer: "Contract",
      explanation: "Contract means to become smaller."
    },
    {
      question: "Choose the grammatically correct sentence.",
      options: [
        "She go to college.",
        "She going to college.",
        "She goes to college.",
        "She gone to college."
      ],
      answer: "She goes to college.",
      explanation: "With 'she' in the simple present tense, use 'goes'."
    },
    {
      question: "Fill in the blank: He is interested ___ programming.",
      options: ["on", "at", "in", "for"],
      answer: "in",
      explanation: "The correct phrase is 'interested in'."
    },
    {
      question: "Choose the correctly spelled word.",
      options: ["Recieve", "Receive", "Receeve", "Receve"],
      answer: "Receive",
      explanation: "The correct spelling is Receive."
    }
  ]
};

export default function AptitudePreparation() {
  const [category, setCategory] = useState("Quantitative Aptitude");
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState({});
  const [timeLeft, setTimeLeft] = useState(300);
  const [finished, setFinished] = useState(false);

  const [attempts, setAttempts] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState("");

  const finishLock = useRef(false);

  const questions = questionBank[category];

  const score = questions.reduce(
    (total, question, index) =>
      total + (selected[index] === question.answer ? 1 : 0),
    0
  );

  // Fetch the logged-in student's previous attempts
  const loadAttempts = async () => {
    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        setAttempts([]);
        return;
      }

      const { data, error } = await supabase
        .from("aptitude_attempts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setAttempts(data || []);
    } catch (error) {
      console.error("Error loading aptitude history:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadAttempts();
  }, []);

  // Save the completed test to Supabase
  const finishTest = async () => {
    if (finishLock.current) return;

    finishLock.current = true;

    setFinished(true);
    setStarted(false);
    setSaveMessage("Saving your result...");

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error("Please log in to save your test result.");
      }

      const answerDetails = questions.map((question, index) => ({
        question: question.question,
        selected_answer: selected[index] || "Not answered",
        correct_answer: question.answer,
        is_correct: selected[index] === question.answer,
        explanation: question.explanation
      }));

      const { error } = await supabase
        .from("aptitude_attempts")
        .insert({
          user_id: user.id,
          category,
          score,
          correct_answers: score,
          total_questions: questions.length,
          time_taken_seconds: 300 - timeLeft,
          answers: answerDetails
        });

      if (error) throw error;

      setSaveMessage("Your result has been saved successfully!");

      await loadAttempts();
    } catch (error) {
      console.error("Error saving aptitude result:", error);
      setSaveMessage(`Could not save result: ${error.message}`);
    }
  };

  useEffect(() => {
    if (!started || finished) return;

    if (timeLeft <= 0) {
      finishTest();
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [started, finished, timeLeft]);

  const startTest = () => {
    finishLock.current = false;
    setSelected({});
    setCurrent(0);
    setTimeLeft(300);
    setFinished(false);
    setSaveMessage("");
    setStarted(true);
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  };

  const categoryPerformance = Object.keys(questionBank).map((item) => {
  const categoryAttempts = attempts.filter(
    (attempt) => attempt.category === item
  );

  const average = categoryAttempts.length
    ? Math.round(
        categoryAttempts.reduce(
          (total, attempt) =>
            total +
            (attempt.score / attempt.total_questions) * 100,
          0
        ) / categoryAttempts.length
      )
    : 0;

  return {
    category: item,
    totalAttempts: categoryAttempts.length,
    average
  };
});

const totalTests = attempts.length;

const overallAverage = totalTests
  ? Math.round(
      attempts.reduce(
        (total, attempt) =>
          total +
          (attempt.score / attempt.total_questions) * 100,
        0
      ) / totalTests
    )
  : 0;

const bestCategory = [...categoryPerformance]
  .filter((item) => item.totalAttempts > 0)
  .sort((a, b) => b.average - a.average)[0];

  return (
    <div className="aptitude-container">
      <div className="aptitude-header">
        <div>
          <span className="aptitude-label">PLACEMENT PREPARATION</span>
          <h1>AI Aptitude Practice</h1>
          <p>
            Improve your placement skills through timed practice tests.
          </p>
        </div>
      </div>

      {!started && !finished && (
        <div className="aptitude-card">
          <h2>Select your practice category</h2>

          <div className="aptitude-categories">
            {Object.keys(questionBank).map((item) => (
              <button
                key={item}
                className={category === item ? "active" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
                <span>5 Questions</span>
              </button>
            ))}
          </div>

          <div className="aptitude-info">
            <p>⏱ Duration: 5 minutes</p>
            <p>📝 Questions: 5</p>
            <p>🎯 Each correct answer: 1 mark</p>
          </div>

          <button className="aptitude-primary" onClick={startTest}>
            Start Practice Test
          </button>

          <div className="aptitude-history">
  <h2>Your Performance Overview</h2>

  <div className="aptitude-categories">
    <div className="aptitude-review">
      <strong>Total Tests</strong>
      <h2>{totalTests}</h2>
    </div>

    <div className="aptitude-review">
      <strong>Overall Average</strong>
      <h2>{overallAverage}%</h2>
    </div>

    <div className="aptitude-review">
      <strong>Best Category</strong>
      <p>
        {bestCategory ? bestCategory.category : "No tests yet"}
      </p>
    </div>
  </div>

  <h3>Category-wise Performance</h3>

  {categoryPerformance.map((item) => (
    <div className="aptitude-review" key={item.category}>
      <strong>{item.category}</strong>

      <p>Attempts: {item.totalAttempts}</p>

      <p>Average Score: {item.average}%</p>

      <div className="aptitude-progress">
        <div style={{ width: `${item.average}%` }} />
      </div>
    </div>
  ))}
</div>

          <div className="aptitude-history">
            <h2>Your Previous Attempts</h2>

            {historyLoading ? (
              <p>Loading your test history...</p>
            ) : attempts.length === 0 ? (
              <p>No previous attempts found. Complete your first test!</p>
            ) : (
              attempts.map((attempt) => (
                <div className="aptitude-review" key={attempt.id}>
                  <strong>{attempt.category}</strong>
                  <p>
                    Score: {attempt.score}/{attempt.total_questions}
                  </p>
                  <p>
                    Percentage:{" "}
                    {Math.round(
                      (attempt.score / attempt.total_questions) * 100
                    )}%
                  </p>
                  <p>
                    Date: {new Date(attempt.created_at).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {started && (
        <div className="aptitude-card">
          <div className="aptitude-test-header">
            <span>{category}</span>
            <strong>⏱ {formatTime(timeLeft)}</strong>
          </div>

          <div className="aptitude-progress">
            <div
              style={{
                width: `${((current + 1) / questions.length) * 100}%`
              }}
            />
          </div>

          <p>
            Question {current + 1} of {questions.length}
          </p>

          <h2>{questions[current].question}</h2>

          <div className="aptitude-options">
            {questions[current].options.map((option) => (
              <button
                key={option}
                className={
                  selected[current] === option ? "selected" : ""
                }
                onClick={() =>
                  setSelected((previous) => ({
                    ...previous,
                    [current]: option
                  }))
                }
              >
                {option}
              </button>
            ))}
          </div>

          <div className="aptitude-navigation">
            <button
              disabled={current === 0}
              onClick={() => setCurrent((previous) => previous - 1)}
            >
              Previous
            </button>

            {current < questions.length - 1 ? (
              <button
                onClick={() => setCurrent((previous) => previous + 1)}
              >
                Next
              </button>
            ) : (
              <button onClick={finishTest}>
                Submit Test
              </button>
            )}
          </div>
        </div>
      )}

      {finished && (
        <div className="aptitude-card aptitude-result">
          <h2>Practice Test Completed!</h2>

          <div className="aptitude-score">
            {score}/{questions.length}
          </div>

          <h3>
            {Math.round((score / questions.length) * 100)}% Score
          </h3>

          <p>{saveMessage}</p>

          <h3>Answer Review</h3>

          {questions.map((question, index) => (
            <div className="aptitude-review" key={index}>
              <strong>
                {index + 1}. {question.question}
              </strong>
              <p>Your answer: {selected[index] || "Not answered"}</p>
              <p>Correct answer: {question.answer}</p>
              <p>{question.explanation}</p>
            </div>
          ))}

          <button className="aptitude-primary" onClick={startTest}>
            Try Again
          </button>

          <button
            className="aptitude-secondary"
            onClick={() => {
              setFinished(false);
              setSaveMessage("");
            }}
          >
            Back to Categories
          </button>
        </div>
      )}
    </div>
  );
}
