import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  console.log('Starting SmartLife AI Server...');
  const app = express();
  const PORT = process.env.PORT || 3000;
  console.log(`PORT is ${PORT}`);

  app.use(express.json());

  app.get('/health', (req, res) => {
    res.send('OK');
  });

  // --- Advanced AI Logic Engine ---

  /**
   * AI Priority Engine
   * Formula: Score = (CategoryWeight * 1.5) + (UrgencyScore * 2.0) + (Difficulty * 1.0) + (Importance * 1.0)
   * 
   * Category Weights:
   * - Exam: 10 (Critical)
   * - Assignment: 8 (High)
   * - Skill: 6 (Medium)
   * - Sports: 5 (Vital for health)
   * - Personal: 4 (Maintenance)
   */
  /**
   * AI Priority Engine (v4.0)
   * Considers: Category, Urgency, Difficulty, and Performance History
   */
  function calculatePriority(task: any, missedTasksCount: number = 0) {
    const categoryWeights: any = {
      'exam': 12, // Increased for AI Assistant
      'assignment': 8,
      'skill': 6,
      'sports': 5,
      'personal': 4
    };

    const baseWeight = categoryWeights[task.category] || 5;
    const difficulty = parseInt(task.difficulty) || 2;
    
    const today = new Date();
    const deadline = new Date(task.deadline);
    const diffTime = deadline.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Urgency: Exponential increase as deadline nears
    const urgencyScore = diffDays <= 0 ? 20 : Math.max(0, 15 - diffDays);

    // Performance Penalty: If user missed this task before, it becomes critical
    const missPenalty = missedTasksCount * 5;

    return (baseWeight * 2) + (urgencyScore * 1.5) + (difficulty * 2) + missPenalty;
  }

  /**
   * Rule-Based Question Practice Engine
   */
  function getPracticeSuggestions(task: any) {
    const difficulty = parseInt(task.difficulty);
    if (task.category === 'exam') {
      if (difficulty >= 3) return `Solve 3 past-paper questions and 1 mock exam block.`;
      return `Complete 5 medium-difficulty practice problems.`;
    }
    if (task.category === 'skill') return `Implement a small project module without looking at references.`;
    if (task.category === 'assignment') return `Draft the core structure and peer-review one section.`;
    return `Summarize key concepts using the Feynman Technique (explain to a 5-year old).`;
  }

  /**
   * AI Study Strategy Advisor
   */
  function getStudyStrategy(load: number, energy: string) {
    if (energy === 'low') return "Focus on 'Low-Stakes' revision. Avoid new complex topics today.";
    if (load > 80) return "Use the Pomodoro Technique (50/10) to maintain high-intensity focus without burnout.";
    if (energy === 'high') return "Eat the Frog: Tackle your hardest 'Deep Focus' task first while your neuroplasticity is peaking.";
    return "Active Recall: Close your books every 20 minutes and write down everything you remember.";
  }

  /**
   * Advanced AI Optimization Engine (v4.0 - TRUE STUDY ASSISTANT)
   */
  function optimizeSchedule(tasks: any[], preferences: any, performanceData: any = {}) {
    const availableHours = parseFloat(preferences.availableHours) || 8;
    const energyState = preferences.energyState || 'moderate';
    const sleepEnd = preferences.sleepEnd || '07:00';
    const sleepStart = preferences.sleepStart || '23:00';
    
    let explanations: string[] = [];
    let practiceSuggestions: any[] = [];
    let cognitiveLoadAccumulator = 0;
    const MAX_DAILY_COGNITIVE_LOAD = 100;
    
    // 1. Task Expansion with AI Revision & Practice Logic
    let expandedTasks: any[] = [];
    tasks.forEach(task => {
      const isMissed = performanceData.missedTasks?.some((m: string) => m.startsWith(task.name));
      
      if (task.category === 'exam') {
        // Core Study Block (Blue)
        expandedTasks.push({ 
          ...task, 
          name: `${task.name} (Study)`, 
          duration: 90, 
          cognitiveWeight: 30,
          category: 'exam' 
        });

        // AI Revision Block (Teal) - Spaced Repetition Logic
        expandedTasks.push({ 
          ...task, 
          name: `${task.name} (Revision)`, 
          duration: 30, 
          cognitiveWeight: 15,
          category: 'revision' 
        });

        // AI Practice Block (Yellow) - Active Recall
        expandedTasks.push({ 
          ...task, 
          name: `${task.name} (Practice)`, 
          duration: 45, 
          cognitiveWeight: 25,
          category: 'practice' 
        });

        practiceSuggestions.push({
          task: task.name,
          suggestion: getPracticeSuggestions(task)
        });
      } else {
        expandedTasks.push({ 
          ...task, 
          duration: isMissed ? 90 : 60, // Increase duration if missed before
          cognitiveWeight: isMissed ? 25 : 15 
        });
      }
    });

    // 2. Sort by AI Priority
    expandedTasks = expandedTasks.map(t => ({ 
      ...t, 
      priority: calculatePriority(t, performanceData.missedTasks?.filter((m: string) => m.startsWith(t.name)).length || 0)
    }));
    expandedTasks.sort((a, b) => b.priority - a.priority);

    // 3. Allocation
    const schedule = [];
    let currentTime = new Date();
    const [sHour, sMin] = sleepEnd.split(':').map(Number);
    currentTime.setHours(sHour, sMin, 0, 0);

    const totalMinutes = availableHours * 60;
    let allocatedMinutes = 0;
    let studyMinutes = 0;

    const formatTime = (date: Date) => {
      return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    };

    for (const task of expandedTasks) {
      if (cognitiveLoadAccumulator + (task.cognitiveWeight || 0) > MAX_DAILY_COGNITIVE_LOAD) {
        explanations.push(`AI Guard: Skipped ${task.name} to keep your cognitive load within safe limits.`);
        continue;
      }

      const [eHour, eMin] = sleepStart.split(':').map(Number);
      const sleepStartTime = new Date(currentTime);
      sleepStartTime.setHours(eHour, eMin, 0, 0);
      
      // If sleep time is before start time, it means it's the next day
      if (sleepStartTime < currentTime) {
        sleepStartTime.setDate(sleepStartTime.getDate() + 1);
      }

      const taskEndTime = new Date(currentTime);
      taskEndTime.setMinutes(taskEndTime.getMinutes() + task.duration);

      if (allocatedMinutes + task.duration > totalMinutes || taskEndTime > sleepStartTime) continue;

      const hour = currentTime.getHours();
      const isPeakWindow = hour >= 8 && hour < 13;

      // AI Logic: Place high-load tasks in peak windows
      if (task.cognitiveWeight >= 25 && !isPeakWindow && energyState !== 'high') {
        continue; 
      }

      const start = new Date(currentTime);
      currentTime.setMinutes(currentTime.getMinutes() + task.duration);
      const end = new Date(currentTime);

      schedule.push({
        ...task,
        start: formatTime(start),
        end: formatTime(end),
        icon: getCategoryIcon(task.category)
      });

      allocatedMinutes += task.duration;
      cognitiveLoadAccumulator += (task.cognitiveWeight || 0);
      if (['exam', 'assignment', 'skill', 'revision', 'practice'].includes(task.category)) studyMinutes += task.duration;

      // AI Auto-Breaks
      const breakTime = energyState === 'low' ? 20 : 15;
      if (allocatedMinutes + breakTime <= totalMinutes) {
        const bStart = new Date(currentTime);
        currentTime.setMinutes(currentTime.getMinutes() + breakTime);
        schedule.push({
          name: 'Recovery Break 🌿',
          category: 'break',
          start: formatTime(bStart),
          end: formatTime(currentTime),
          duration: breakTime,
          icon: '🌿'
        });
        allocatedMinutes += breakTime;
      }
    }

    return {
      schedule,
      metrics: { 
        productivityScore: Math.min(100, Math.round((studyMinutes / (availableHours * 60)) * 100)), 
        balanceScore: Math.min(100, Math.round((allocatedMinutes / totalMinutes) * 100)), 
        cognitiveLoad: cognitiveLoadAccumulator,
        burnoutRisk: cognitiveLoadAccumulator > 85 ? 'High' : 'Low'
      },
      explanations,
      practiceSuggestions,
      strategy: getStudyStrategy(cognitiveLoadAccumulator, energyState),
      aiReport: generateAIReport(cognitiveLoadAccumulator, energyState, studyMinutes)
    };
  }

  function generateAIReport(load: number, energy: string, studyMins: number) {
    let report = "Your cognitive load is well-balanced. ";
    if (load > 85) report = "You're pushing your mental limits today. Great focus, but watch for fatigue. ";
    else if (load < 40) report = "Today is a light day. Good for deep recovery or side projects. ";
    
    if (energy === 'tired') report += "Since you're feeling tired, I've added extra recovery windows. ";
    if (studyMins > 300) report += "A significant deep-work day. Ensure you get quality sleep tonight.";
    return report;
  }

  function getCategoryIcon(cat: string) {
    const icons: any = {
      'exam': '📖',
      'revision': '🔄',
      'practice': '🧪',
      'assignment': '✍️',
      'sports': '🏃',
      'skill': '💡',
      'personal': '🌱',
      'break': '🌿'
    };
    return icons[cat] || '📌';
  }

  // --- API Routes ---

  app.post('/api/generate-advanced-schedule', (req, res) => {
    try {
      const { tasks, preferences, performanceData } = req.body;
      const result = optimizeSchedule(tasks, preferences, performanceData);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Serve static files and Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`SmartLife AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
