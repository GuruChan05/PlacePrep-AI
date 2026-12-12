
import { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";

const problems = [
  {
    id: 1, title: "Two Sum", topic: "Arrays", difficulty: "Easy",
    description: "Find the indices of two numbers whose sum equals the target.",
    input: "nums = [2, 7, 11, 15], target = 9",
    output: "[0, 1]",
    hint: "Use a HashMap to store previously visited numbers.",
    java: `import java.util.*;
class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your code here
        return new int[]{};
    }
}`,
    python: `def two_sum(nums, target):
    # Write your code here
    pass`,
    javaSolution: `import java.util.*;
class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int remaining = target - nums[i];
            if (map.containsKey(remaining))
                return new int[]{map.get(remaining), i};
            map.put(nums[i], i);
        }
        return new int[]{-1, -1};
    }
}`,
    pythonSolution: `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        remaining = target - num
        if remaining in seen:
            return [seen[remaining], i]
        seen[num] = i
    return [-1, -1]`
  },
  {
    id: 2, title: "Reverse a String", topic: "Strings", difficulty: "Easy",
    description: "Return the given string in reverse order.",
    input: 's = "hello"', output: '"olleh"',
    hint: "Try two pointers or a reverse operation.",
    java: `class Solution {
    public String reverseString(String s) {
        // Write your code here
        return "";
    }
}`,
    python: `def reverse_string(s):
    # Write your code here
    pass`,
    javaSolution: `class Solution {
    public String reverseString(String s) {
        return new StringBuilder(s).reverse().toString();
    }
}`,
    pythonSolution: `def reverse_string(s):
    return s[::-1]`
  },
  {
    id: 3, title: "Palindrome Check", topic: "Strings", difficulty: "Easy",
    description: "Check whether a string reads the same forward and backward.",
    input: 's = "madam"', output: "true",
    hint: "Compare characters from both ends.",
    java: `class Solution {
    public boolean isPalindrome(String s) {
        // Write your code here
        return false;
    }
}`,
    python: `def is_palindrome(s):
    # Write your code here
    pass`,
    javaSolution: `class Solution {
    public boolean isPalindrome(String s) {
        int left = 0, right = s.length() - 1;
        while (left < right) {
            if (s.charAt(left++) != s.charAt(right--))
                return false;
        }
        return true;
    }
}`,
    pythonSolution: `def is_palindrome(s):
    return s == s[::-1]`
  },
  {
    id: 4, title: "Second Largest Element", topic: "Arrays", difficulty: "Easy",
    description: "Find the second largest distinct number in an array.",
    input: "arr = [10, 5, 20, 8, 20]", output: "10",
    hint: "Track the largest and second largest values in one traversal.",
    java: `class Solution {
    public int secondLargest(int[] arr) {
        // Write your code here
        return -1;
    }
}`,
    python: `def second_largest(arr):
    # Write your code here
    pass`,
    javaSolution: `class Solution {
    public int secondLargest(int[] arr) {
        int first = Integer.MIN_VALUE;
        int second = Integer.MIN_VALUE;
        for (int n : arr) {
            if (n > first) {
                second = first;
                first = n;
            } else if (n > second && n != first) {
                second = n;
            }
        }
        return second == Integer.MIN_VALUE ? -1 : second;
    }
}`,
    pythonSolution: `def second_largest(arr):
    values = sorted(set(arr), reverse=True)
    return values[1] if len(values) >= 2 else -1`
  },
  {
    id: 5, title: "Find Maximum Element", topic: "Arrays", difficulty: "Easy",
    description: "Find the largest element in an integer array.",
    input: "arr = [4, 9, 2, 15, 7]", output: "15",
    hint: "Maintain a variable containing the largest value.",
    java: `class Solution {
    public int findMax(int[] arr) {
        // Write your code here
        return 0;
    }
}`,
    python: `def find_max(arr):
    # Write your code here
    pass`,
    javaSolution: `class Solution {
    public int findMax(int[] arr) {
        int max = arr[0];
        for (int n : arr) max = Math.max(max, n);
        return max;
    }
}`,
    pythonSolution: `def find_max(arr):
    return max(arr)`
  },
  {
    id: 6, title: "Remove Duplicates", topic: "Arrays", difficulty: "Easy",
    description: "Return an array containing only distinct elements, preserving their order.",
    input: "arr = [1, 2, 2, 3, 1]", output: "[1, 2, 3]",
    hint: "Use a Set to track elements already seen.",
    java: `import java.util.*;
class Solution {
    public int[] removeDuplicates(int[] arr) {
        // Write your code here
        return new int[]{};
    }
}`,
    python: `def remove_duplicates(arr):
    # Write your code here
    pass`,
    javaSolution: `import java.util.*;
class Solution {
    public int[] removeDuplicates(int[] arr) {
        Set<Integer> set = new LinkedHashSet<>();
        for (int n : arr) set.add(n);
        return set.stream().mapToInt(Integer::intValue).toArray();
    }
}`,
    pythonSolution: `def remove_duplicates(arr):
    return list(dict.fromkeys(arr))`
  },
  {
    id: 7, title: "Anagram Check", topic: "Strings", difficulty: "Easy",
    description: "Check whether two strings contain the same characters with the same frequencies.",
    input: 's1 = "listen", s2 = "silent"', output: "true",
    hint: "Compare sorted characters or character frequencies.",
    java: `import java.util.*;
class Solution {
    public boolean isAnagram(String s1, String s2) {
        // Write your code here
        return false;
    }
}`,
    python: `def is_anagram(s1, s2):
    # Write your code here
    pass`,
    javaSolution: `import java.util.*;
class Solution {
    public boolean isAnagram(String s1, String s2) {
        char[] a = s1.toCharArray();
        char[] b = s2.toCharArray();
        Arrays.sort(a);
        Arrays.sort(b);
        return Arrays.equals(a, b);
    }
}`,
    pythonSolution: `def is_anagram(s1, s2):
    return sorted(s1) == sorted(s2)`
  },
  {
    id: 8, title: "First Non-Repeating Character", topic: "Strings", difficulty: "Medium",
    description: "Find the first character that appears only once in a string.",
    input: 's = "swiss"', output: '"w"',
    hint: "Count each character, then scan the string again.",
    java: `import java.util.*;
class Solution {
    public char firstUnique(String s) {
        // Write your code here
        return '#';
    }
}`,
    python: `def first_unique(s):
    # Write your code here
    pass`,
    javaSolution: `import java.util.*;
class Solution {
    public char firstUnique(String s) {
        Map<Character, Integer> count = new LinkedHashMap<>();
        for (char c : s.toCharArray())
            count.put(c, count.getOrDefault(c, 0) + 1);
        for (char c : s.toCharArray())
            if (count.get(c) == 1) return c;
        return '#';
    }
}`,
    pythonSolution: `def first_unique(s):
    for c in s:
        if s.count(c) == 1:
            return c
    return None`
  },
  {
    id: 9, title: "Binary Search", topic: "Searching", difficulty: "Medium",
    description: "Find the target value's index in a sorted array. Return -1 if not found.",
    input: "arr = [1, 3, 5, 7, 9], target = 7", output: "3",
    hint: "Repeatedly divide the search range into two halves.",
    java: `class Solution {
    public int binarySearch(int[] arr, int target) {
        // Write your code here
        return -1;
    }
}`,
    python: `def binary_search(arr, target):
    # Write your code here
    pass`,
    javaSolution: `class Solution {
    public int binarySearch(int[] arr, int target) {
        int left = 0, right = arr.length - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
}`,
    pythonSolution: `def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`
  },
  {
    id: 10, title: "Bubble Sort", topic: "Sorting", difficulty: "Easy",
    description: "Sort an integer array in ascending order using Bubble Sort.",
    input: "arr = [5, 1, 4, 2, 8]", output: "[1, 2, 4, 5, 8]",
    hint: "Compare adjacent elements and swap them when they are in the wrong order.",
    java: `class Solution {
    public int[] bubbleSort(int[] arr) {
        // Write your code here
        return arr;
    }
}`,
    python: `def bubble_sort(arr):
    # Write your code here
    pass`,
    javaSolution: `class Solution {
    public int[] bubbleSort(int[] arr) {
        for (int i = 0; i < arr.length; i++) {
            for (int j = 0; j < arr.length - i - 1; j++) {
                if (arr[j] > arr[j + 1]) {
                    int temp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = temp;
                }
            }
        }
        return arr;
    }
}`,
    pythonSolution: `def bubble_sort(arr):
    arr = arr[:]
    for i in range(len(arr)):
        for j in range(len(arr) - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr`
  },
  {
    id: 11, title: "Reverse a Linked List", topic: "Linked Lists", difficulty: "Medium",
    description: "Reverse a singly linked list and return its new head.",
    input: "1 -> 2 -> 3 -> 4 -> null",
    output: "4 -> 3 -> 2 -> 1 -> null",
    hint: "Maintain previous, current and next pointers.",
    java: `class Solution {
    public ListNode reverseList(ListNode head) {
        // Write your code here
        return null;
    }
}`,
    python: `def reverse_list(head):
    # Write your code here
    pass`,
    javaSolution: `class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode previous = null, current = head;
        while (current != null) {
            ListNode next = current.next;
            current.next = previous;
            previous = current;
            current = next;
        }
        return previous;
    }
}`,
    pythonSolution: `def reverse_list(head):
    previous = None
    current = head
    while current:
        next_node = current.next
        current.next = previous
        previous = current
        current = next_node
    return previous`
  },
  {
    id: 12, title: "Binary Tree Inorder Traversal", topic: "Trees", difficulty: "Medium",
    description: "Return the inorder traversal of a binary tree: left, root, right.",
    input: "Root = [1, null, 2, 3]", output: "[1, 3, 2]",
    hint: "Use recursion: visit left subtree, root, then right subtree.",
    java: `import java.util.*;
class Solution {
    public List<Integer> inorderTraversal(TreeNode root) {
        // Write your code here
        return new ArrayList<>();
    }
}`,
    python: `def inorder_traversal(root):
    # Write your code here
    pass`,
    javaSolution: `import java.util.*;
class Solution {
    List<Integer> result = new ArrayList<>();
    public List<Integer> inorderTraversal(TreeNode root) {
        if (root == null) return result;
        inorderTraversal(root.left);
        result.add(root.val);
        inorderTraversal(root.right);
        return result;
    }
}`,
    pythonSolution: `def inorder_traversal(root):
    result = []
    def dfs(node):
        if not node:
            return
        dfs(node.left)
        result.append(node.val)
        dfs(node.right)
    dfs(root)
    return result`
  }
];

const topics = [
  "All", "Arrays", "Strings", "Linked Lists",
  "Trees", "Searching", "Sorting"
];

export default function DSACodingPractice() {
  const [topic, setTopic] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [language, setLanguage] = useState("java");
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [completed, setCompleted] = useState([]);
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [savingProgress, setSavingProgress] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");

  // Load the logged-in student's saved DSA progress
  useEffect(() => {
    const loadProgress = async () => {
      try {
        setLoadingProgress(true);

        const { data: { user }, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          setProgressMessage("Please log in to save your progress.");
          return;
        }

        const { data, error } = await supabase
          .from("dsa_progress")
          .select("problem_id")
          .eq("user_id", user.id)
          .eq("completed", true);

        if (error) throw error;

        setCompleted(
          (data || []).map((item) => Number(item.problem_id))
        );

        setProgressMessage("");
      } catch (error) {
        console.error("Error loading DSA progress:", error);
        setProgressMessage("Unable to load saved progress.");
      } finally {
        setLoadingProgress(false);
      }
    };

    loadProgress();
  }, []);

  const filteredProblems = problems.filter((p) =>
    (topic === "All" || p.topic === topic) &&
    (difficulty === "All" || p.difficulty === difficulty)
  );

  const openProblem = (problem) => {
    setSelectedProblem(problem);
    setLanguage("java");
    setCode(problem.java);
    setCustomInput(problem.input);
    setShowHint(false);
    setShowSolution(false);
  };

  const changeLanguage = (nextLanguage) => {
    setLanguage(nextLanguage);

    setCode(
      nextLanguage === "java"
        ? selectedProblem.java
        : selectedProblem.python
    );
  };

  // Save completed problem to Supabase
  const markCompleted = async () => {
    if (!selectedProblem || savingProgress) return;

    try {
      setSavingProgress(true);
      setProgressMessage("");

      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setProgressMessage("Please log in to save your progress.");
        return;
      }

      const { error } = await supabase
        .from("dsa_progress")
        .upsert(
          {
            user_id: user.id,
            problem_id: String(selectedProblem.id),
            completed: true,
            completed_at: new Date().toISOString()
          },
          {
            onConflict: "user_id,problem_id"
          }
        );

      if (error) throw error;

      setCompleted((previous) =>
        previous.includes(selectedProblem.id)
          ? previous
          : [...previous, selectedProblem.id]
      );

      setProgressMessage("Problem completion saved successfully!");
    } catch (error) {
      console.error("Error saving DSA progress:", error);
      setProgressMessage("Unable to save progress. Please try again.");
    } finally {
      setSavingProgress(false);
    }
  };

  const progress = Math.round(
    (completed.length / problems.length) * 100
  );

  return (
    <div className="aptitude-container">
      <div className="aptitude-header">
        <div>
          <span className="aptitude-label">
            PLACEMENT PREPARATION
          </span>
          <h1>DSA Coding Practice</h1>
          <p>
            Practice coding problems and prepare for technical interviews.
          </p>
        </div>
      </div>

      <div className="aptitude-card">
        <h2>Your Coding Progress</h2>

        {loadingProgress ? (
          <p>Loading your saved progress...</p>
        ) : (
          <>
            <h3>
              {completed.length} / {problems.length} Problems Completed
            </h3>

            <div className="aptitude-progress">
              <div style={{ width: `${progress}%` }} />
            </div>

            <p>{progress}% completed</p>
          </>
        )}

        {progressMessage && (
          <p role="status">{progressMessage}</p>
        )}

        <h3>Topics</h3>

        <div className="aptitude-categories">
          {topics.map((item) => (
            <button
              key={item}
              className={topic === item ? "active" : ""}
              onClick={() => setTopic(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <h3>Difficulty</h3>

        <div className="aptitude-categories">
          {["All", "Easy", "Medium", "Hard"].map((item) => (
            <button
              key={item}
              className={difficulty === item ? "active" : ""}
              onClick={() => setDifficulty(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {!selectedProblem ? (
        <div className="aptitude-card">
          <h2>Available Problems ({filteredProblems.length})</h2>

          {filteredProblems.map((problem) => (
            <div className="aptitude-review" key={problem.id}>
              <strong>
                {problem.id}. {problem.title}
              </strong>

              <p>
                {problem.topic} | {problem.difficulty}
              </p>

              <p>
                {completed.includes(problem.id)
                  ? "✓ Completed"
                  : "Not completed"}
              </p>

              <button
                className="aptitude-primary"
                onClick={() => openProblem(problem)}
              >
                Solve Problem
              </button>
            </div>
          ))}

          {filteredProblems.length === 0 && (
            <p>No problems found.</p>
          )}
        </div>
      ) : (
        <div className="aptitude-card">
          <button
            className="aptitude-secondary"
            onClick={() => {
              setSelectedProblem(null);
              setProgressMessage("");
            }}
          >
            ← Back to Problems
          </button>

          <h2>{selectedProblem.title}</h2>

          <p>
            {selectedProblem.topic} | {selectedProblem.difficulty}
          </p>

          <p>{selectedProblem.description}</p>

          <h3>Sample Input</h3>
          <pre>{selectedProblem.input}</pre>

          <h3>Expected Output</h3>
          <pre>{selectedProblem.output}</pre>

          <button
            className="aptitude-secondary"
            onClick={() => setShowHint(!showHint)}
          >
            {showHint ? "Hide Hint" : "Show Hint"}
          </button>

          {showHint && (
            <div className="aptitude-review">
              <strong>Hint</strong>
              <p>{selectedProblem.hint}</p>
            </div>
          )}

          <h3>Programming Language</h3>

          <div className="aptitude-categories">
            <button
              className={language === "java" ? "active" : ""}
              onClick={() => changeLanguage("java")}
            >
              Java
            </button>

            <button
              className={language === "python" ? "active" : ""}
              onClick={() => changeLanguage("python")}
            >
              Python
            </button>
          </div>

          <div style={{ marginTop: 20 }}>
            <h3>Your Code Editor</h3>

            <p>Write and edit your solution below.</p>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              style={{
                width: "100%",
                minHeight: 360,
                padding: 16,
                background: "#111827",
                color: "#e5e7eb",
                border: "1px solid #374151",
                borderRadius: 10,
                fontFamily: "monospace",
                fontSize: 14,
                lineHeight: 1.6,
                resize: "vertical",
                boxSizing: "border-box"
              }}
            />
          </div>

          <h3>Practice Input</h3>

          <textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Enter your test input here..."
            rows={4}
            style={{
              width: "100%",
              padding: 12,
              borderRadius: 8,
              border: "1px solid #9ca3af",
              boxSizing: "border-box",
              fontFamily: "monospace"
            }}
          />

          <div className="aptitude-review" style={{ marginTop: 16 }}>
            <strong>Practice Notes</strong>
            <p>
              Use the sample input and expected output to check
              your solution manually. Code execution is not enabled.
            </p>
          </div>

          <div className="aptitude-categories">
            <button
              className="aptitude-secondary"
              onClick={() => {
                setCode(
                  language === "java"
                    ? selectedProblem.java
                    : selectedProblem.python
                );
              }}
            >
              Reset Code
            </button>

            <button
              className="aptitude-secondary"
              onClick={() => setShowSolution(!showSolution)}
            >
              {showSolution
                ? "Hide Solution"
                : "View Reference Solution"}
            </button>

            <button
              className="aptitude-primary"
              onClick={markCompleted}
              disabled={
                savingProgress ||
                completed.includes(selectedProblem.id)
              }
            >
              {savingProgress
                ? "Saving..."
                : completed.includes(selectedProblem.id)
                  ? "Completed ✓"
                  : "Mark as Completed"}
            </button>
          </div>

          {progressMessage && (
            <p role="status">{progressMessage}</p>
          )}

          {showSolution && (
            <>
              <h3>Reference Solution</h3>

              <pre className="aptitude-review">
                {language === "java"
                  ? selectedProblem.javaSolution
                  : selectedProblem.pythonSolution}
              </pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}