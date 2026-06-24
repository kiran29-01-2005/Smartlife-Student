import { GoogleGenAI, Type } from "@google/genai";

document.addEventListener('DOMContentLoaded', () => {
    const navItems = document.querySelectorAll('.nav-item');
    const tabContents = document.querySelectorAll('.tab-content');
    const taskList = document.getElementById('inventory-list');
    
    let tasks = [];
    let currentSchedule = [];
    let completedTasks = new Set();
    let missedTasks = new Set();

    // Tab Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const tab = item.dataset.tab;
            navItems.forEach(n => n.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            item.classList.add('active');
            document.getElementById(`tab-${tab}`).classList.add('active');
            
            if (tab === 'schedule') {
                const activeViewBtn = document.querySelector('.view-btn.active');
                if (activeViewBtn) {
                    const activeView = activeViewBtn.dataset.view;
                    if (activeView === 'calendar') renderCalendar(currentSchedule);
                    else renderTodo(currentSchedule);
                }
            }
        });
    });

    // Category Logic (Show/Hide Syllabus)
    document.getElementById('task-category').addEventListener('change', (e) => {
        const syllabusGroup = document.getElementById('syllabus-group');
        syllabusGroup.style.display = e.target.value === 'exam' ? 'block' : 'none';
    });

    // Add Task
    document.getElementById('add-task-btn').addEventListener('click', () => {
        const name = document.getElementById('task-name').value;
        const category = document.getElementById('task-category').value;
        const deadline = document.getElementById('task-deadline').value;
        const difficulty = document.getElementById('task-difficulty').value;
        const syllabusBlocks = document.getElementById('task-syllabus').value;

        if (!name || !deadline) {
            alert('Please fill in name and deadline');
            return;
        }

        const task = { id: Date.now(), name, category, deadline, difficulty, syllabusBlocks };
        tasks.push(task);
        renderInventory();
        
        // Reset form
        document.getElementById('task-name').value = '';
    });

    function renderInventory() {
        taskList.innerHTML = tasks.length ? '' : '<p class="empty-msg">No tasks in inventory.</p>';
        tasks.forEach(task => {
            const div = document.createElement('div');
            div.className = 'task-item';
            div.innerHTML = `
                <div>
                    <strong>${task.name}</strong>
                    <p style="font-size: 0.75rem; color: var(--text-muted)">${task.category} • Due: ${task.deadline}</p>
                </div>
                <button class="btn-delete" onclick="removeTask(${task.id})">🗑️</button>
            `;
            taskList.appendChild(div);
        });
    }

    window.removeTask = (id) => {
        tasks = tasks.filter(t => t.id !== id);
        renderInventory();
    };

    // Theme Toggle
    const darkModeToggle = document.getElementById('dark-mode-toggle');
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', () => {
            document.body.classList.toggle('light-theme');
        });
    }

    // Task Templates
    document.querySelectorAll('.template-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            const today = new Date().toISOString().split('T')[0];
            const templates = {
                study: { name: 'Deep Focus Session 📖', category: 'exam', difficulty: '3' },
                rest: { name: 'Mental Recovery 🌱', category: 'personal', difficulty: '1' }
            };
            const t = templates[type];
            document.getElementById('task-name').value = t.name;
            document.getElementById('task-category').value = t.category;
            document.getElementById('task-difficulty').value = t.difficulty;
            document.getElementById('task-deadline').value = today;
        });
    });

    // What-if Simulation (Auto-update)
    ['pref-hours', 'energy-state', 'sleep-start', 'sleep-end'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
            if (tasks.length) document.getElementById('generate-schedule-btn').click();
        });
    });

    // Generate AI Schedule
    const generateBtn = document.getElementById('generate-schedule-btn');
    const dashboardPlanBtn = document.getElementById('dashboard-plan-btn');
    const welcomePlanBtn = document.getElementById('welcome-plan-btn');
    const welcomeCard = document.getElementById('ai-welcome-card');

    const handleGenerateSchedule = async () => {
        if (!tasks.length) {
            alert('Add some tasks first! Redirecting to Tasks tab...');
            const tasksTab = document.querySelector('[data-tab="tasks"]');
            if (tasksTab) tasksTab.click();
            return;
        }

        const updateBtnState = (loading) => {
            const text = loading ? 'Optimizing...' : '✨ AI Plan My Day';
            [generateBtn, dashboardPlanBtn, welcomePlanBtn].forEach(btn => {
                if (btn) {
                    btn.innerText = text;
                    btn.disabled = loading;
                }
            });
        };

        updateBtnState(true);

        const preferences = {
            availableHours: document.getElementById('pref-hours')?.value || 8,
            energyState: document.getElementById('energy-state')?.value || 'moderate',
            sleepStart: document.getElementById('sleep-start')?.value || '23:00',
            sleepEnd: document.getElementById('sleep-end')?.value || '07:00',
            breakDuration: 15
        };

        const performanceData = {
            missedTasks: Array.from(missedTasks),
            completedTasks: Array.from(completedTasks)
        };

        try {
            const response = await fetch('/api/generate-advanced-schedule', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tasks, preferences, performanceData })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Unknown server error' }));
                throw new Error(errorData.error || `Server responded with ${response.status}`);
            }

            const data = await response.json();
            currentSchedule = data.schedule;
            renderSchedule(data.schedule);
            updateDashboard(data);
            
            // Hide welcome card after generation
            if (welcomeCard) welcomeCard.classList.add('hidden');

            // Switch to schedule tab
            const scheduleTab = document.querySelector('[data-tab="schedule"]');
            if (scheduleTab) scheduleTab.click();

        } catch (error) {
            console.error('Generation Error:', error);
            alert(`Failed to generate schedule: ${error.message}`);
        } finally {
            updateBtnState(false);
        }
    };

    if (generateBtn) generateBtn.addEventListener('click', handleGenerateSchedule);
    if (dashboardPlanBtn) dashboardPlanBtn.addEventListener('click', handleGenerateSchedule);
    if (welcomePlanBtn) welcomePlanBtn.addEventListener('click', handleGenerateSchedule);

    // View Switching
    const viewBtns = document.querySelectorAll('.view-btn');
    const scheduleViews = document.querySelectorAll('.schedule-view');

    viewBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            viewBtns.forEach(b => b.classList.remove('active'));
            scheduleViews.forEach(v => v.classList.remove('active'));
            btn.classList.add('active');
            const targetView = document.getElementById(`view-${view}`);
            if (targetView) targetView.classList.add('active');
            
            // Re-render the active view
            if (view === 'calendar') renderCalendar(currentSchedule);
            else renderTodo(currentSchedule);
        });
    });

    function renderSchedule(schedule) {
        renderCalendar(schedule);
        renderTodo(schedule);
        renderHeatmap(schedule);
        updateTimeIndicator();
    }

    function renderCalendar(schedule) {
        const grid = document.getElementById('calendar-grid');
        if (!grid) return;
        
        // Keep the time indicator
        let indicator = document.getElementById('current-time-indicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'current-time-indicator';
            indicator.className = 'time-indicator';
        }
        grid.innerHTML = '';
        grid.appendChild(indicator);

        // Render time slots
        for (let i = 0; i < 24; i++) {
            const timeLabel = document.createElement('div');
            timeLabel.className = 'time-slot-label';
            timeLabel.innerText = `${i}:00`;
            grid.appendChild(timeLabel);

            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            grid.appendChild(cell);
        }

        // Render tasks
        schedule.forEach(item => {
            if (!item.start || !item.duration) return;

            const [hours, minutes] = item.start.split(':').map(Number);
            const startMinutes = hours * 60 + minutes;
            const top = startMinutes; // 1 minute = 1px
            const height = item.duration;

            const isDone = completedTasks.has(`${item.name}-${item.start}`);
            const isMissed = missedTasks.has(`${item.name}-${item.start}`);
            const taskDiv = document.createElement('div');
            taskDiv.className = `calendar-task cat-${item.category} ${isDone ? 'completed' : ''} ${isMissed ? 'missed' : ''}`;
            taskDiv.style.top = `${top}px`;
            taskDiv.style.height = `${height}px`;
            
            taskDiv.innerHTML = `
                <div class="task-time">${item.start} - ${calculateEndTime(item.start, item.duration)}</div>
                <h5>${item.icon || '📌'} ${item.name}</h5>
                ${isMissed ? '<span class="status-badge">MISSED</span>' : ''}
                ${isDone ? '<span class="status-badge">DONE ✓</span>' : ''}
            `;

            taskDiv.onclick = () => toggleComplete(item.name, item.start);
            taskDiv.oncontextmenu = (e) => {
                e.preventDefault();
                toggleMissed(item.name, item.start);
            };
            grid.appendChild(taskDiv);
        });
    }

    function renderTodo(schedule) {
        const list = document.getElementById('todo-list');
        if (!list) return;
        
        const filtered = schedule.filter(item => item.category !== 'break');
        list.innerHTML = filtered.length ? '' : '<p class="empty-msg">No tasks scheduled yet.</p>';

        filtered.forEach(item => {
            const isDone = completedTasks.has(`${item.name}-${item.start}`);
            const isMissed = missedTasks.has(`${item.name}-${item.start}`);
            const div = document.createElement('div');
            div.className = `todo-item ${isDone ? 'completed' : ''} ${isMissed ? 'missed' : ''}`;
            div.innerHTML = `
                <input type="checkbox" class="todo-checkbox" ${isDone ? 'checked' : ''} 
                    onchange="toggleComplete('${item.name}', '${item.start}')">
                <div class="todo-content">
                    <div class="todo-text">${item.name}</div>
                    <div class="todo-meta">
                        <span class="todo-tag">${item.category}</span>
                        ${item.start ? `<span class="todo-tag">${item.start}</span>` : ''}
                        ${isMissed ? '<span class="todo-tag" style="background: var(--danger); color: white;">MISSED</span>' : ''}
                    </div>
                </div>
                <button class="btn-small" onclick="toggleMissed('${item.name}', '${item.start}')">
                    ${isMissed ? 'Undo' : 'Missed'}
                </button>
            `;
            list.appendChild(div);
        });
    }

    function calculateEndTime(start, duration) {
        const [h, m] = start.split(':').map(Number);
        const totalMinutes = h * 60 + m + duration;
        const endH = Math.floor(totalMinutes / 60) % 24;
        const endM = totalMinutes % 60;
        return `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
    }

    function updateTimeIndicator() {
        const indicator = document.getElementById('current-time-indicator');
        if (!indicator) return;

        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const top = hours * 60 + minutes;
        indicator.style.top = `${top}px`;
    }

    // Modal Handlers
    const closeModalBtn = document.getElementById('close-modal');
    const confirmRescheduleBtn = document.getElementById('confirm-reschedule');
    const modal = document.getElementById('reschedule-modal');

    if (closeModalBtn && modal) {
        closeModalBtn.addEventListener('click', () => {
            modal.classList.add('hidden');
        });
    }

    if (confirmRescheduleBtn && modal) {
        confirmRescheduleBtn.addEventListener('click', () => {
            // Re-trigger optimization
            const generateBtn = document.getElementById('generate-schedule-btn');
            if (generateBtn) generateBtn.click();
            modal.classList.add('hidden');
        });
    }

    // Update indicator every minute
    setInterval(updateTimeIndicator, 60000);

    function renderHeatmap(schedule) {
        const grid = document.getElementById('heatmap-grid');
        if (!grid) return;
        grid.innerHTML = '';
        
        for (let i = 0; i < 24; i++) {
            const square = document.createElement('div');
            square.className = 'heatmap-square';
            
            const tasksInHour = schedule.filter(item => {
                if (!item.start) return false;
                const hour = parseInt(item.start.split(':')[0]);
                return hour === i;
            });

            if (tasksInHour.length > 0) {
                const totalLoad = tasksInHour.reduce((acc, curr) => acc + (curr.cognitiveWeight || 0), 0);
                if (totalLoad > 40) square.style.background = '#818cf8';
                else if (totalLoad > 20) square.style.background = '#a5b4fc';
                else if (totalLoad > 0) square.style.background = '#c7d2fe';
            }
            grid.appendChild(square);
        }
    }

    window.toggleComplete = (name, start) => {
        const key = `${name}-${start}`;
        if (completedTasks.has(key)) completedTasks.delete(key);
        else {
            completedTasks.add(key);
            missedTasks.delete(key);
        }
        
        renderSchedule(currentSchedule);
        updateCompletionRate();
    };

    window.toggleMissed = (name, start) => {
        const key = `${name}-${start}`;
        if (missedTasks.has(key)) missedTasks.delete(key);
        else {
            missedTasks.add(key);
            completedTasks.delete(key);
        }
        
        renderSchedule(currentSchedule);
        updateCompletionRate();
    };

    window.toggleMissed = (name, start) => {
        const key = `${name}-${start}`;
        if (missedTasks.has(key)) missedTasks.delete(key);
        else {
            missedTasks.add(key);
            completedTasks.delete(key);
            
            // Show reschedule modal
            const modal = document.getElementById('reschedule-modal');
            if (modal) modal.classList.remove('hidden');
        }
        
        renderSchedule(currentSchedule);
        updateCompletionRate();
    };

    function updateCompletionRate() {
        const total = currentSchedule.filter(s => s.category !== 'break').length;
        const done = completedTasks.size;
        const rate = total === 0 ? 0 : Math.round((done / total) * 100);
        const el = document.getElementById('completion-score');
        if (el) el.innerText = `${rate}%`;
    }

    function updateDashboard(data) {
        document.getElementById('prod-score').innerText = `${data.metrics.productivityScore}%`;
        document.getElementById('balance-score').innerText = `${data.metrics.balanceScore}%`;
        document.getElementById('load-score').innerText = data.metrics.cognitiveLoad;
        
        const burnoutPill = document.getElementById('burnout-pill');
        burnoutPill.innerText = data.metrics.burnoutRisk;
        burnoutPill.style.background = data.metrics.burnoutRisk === 'High' ? 'rgba(248, 113, 113, 0.1)' : 'rgba(52, 211, 153, 0.1)';
        burnoutPill.style.color = data.metrics.burnoutRisk === 'High' ? 'var(--danger)' : 'var(--accent)';

        const loadStatus = document.getElementById('load-status');
        if (data.metrics.cognitiveLoad > 80) loadStatus.innerText = 'Heavy Load';
        else if (data.metrics.cognitiveLoad > 50) loadStatus.innerText = 'Moderate Load';
        else loadStatus.innerText = 'Optimal';

        // AI Decision Logic
        const intelPanel = document.getElementById('ai-intelligence-panel');
        const explanationList = document.getElementById('explanation-list');
        if (data.explanations && data.explanations.length) {
            intelPanel.classList.remove('hidden');
            explanationList.innerHTML = data.explanations.map(e => `<p>💡 ${e}</p>`).join('');
        } else {
            intelPanel.classList.add('hidden');
        }

        // AI Study Strategy
        const strategyPanel = document.getElementById('ai-strategy-panel');
        const strategyText = document.getElementById('ai-strategy-text');
        if (data.strategy) {
            strategyPanel.classList.remove('hidden');
            strategyText.innerText = data.strategy;
        } else {
            strategyPanel.classList.add('hidden');
        }

        // AI Practice Suggestions
        const practicePanel = document.getElementById('ai-practice-panel');
        const practiceList = document.getElementById('practice-list');
        if (data.practiceSuggestions && data.practiceSuggestions.length) {
            practicePanel.classList.remove('hidden');
            practiceList.innerHTML = data.practiceSuggestions.map(p => `
                <div class="practice-item">
                    <strong>${p.task}:</strong>
                    <p>${p.suggestion}</p>
                </div>
            `).join('');
        } else {
            practicePanel.classList.add('hidden');
        }

        // AI Insight
        const insightPanel = document.getElementById('ai-insight-panel');
        const insightText = document.getElementById('ai-report-text');
        if (data.aiReport) {
            insightPanel.classList.remove('hidden');
            insightText.innerText = data.aiReport;
        } else {
            insightPanel.classList.add('hidden');
        }

        if (data.burnoutWarning) {
            document.getElementById('burnout-alert').classList.remove('hidden');
        } else {
            document.getElementById('burnout-alert').classList.add('hidden');
        }

        updateCompletionRate();
    }

    // AI Assistant FAB Logic
    const aiFab = document.getElementById('ai-assistant-fab');
    const aiMenu = aiFab.querySelector('.ai-menu');
    
    aiFab.addEventListener('click', (e) => {
        if (e.target.closest('.ai-menu-item')) return;
        aiMenu.classList.toggle('hidden');
    });

    document.getElementById('ai-plan-day-fab-btn').addEventListener('click', () => {
        aiMenu.classList.add('hidden');
        handleGenerateSchedule();
    });

    document.getElementById('ai-gen-quiz-btn').addEventListener('click', async () => {
        aiMenu.classList.add('hidden');
        if (tasks.length === 0) return alert('Add some tasks first!');
        
        const examTask = tasks.find(t => t.category === 'exam') || tasks[0];
        const quizModal = document.getElementById('quiz-modal');
        const quizBody = document.getElementById('quiz-body');
        const quizSubject = document.getElementById('quiz-subject');
        
        quizSubject.innerText = `Topic: ${examTask.name}`;
        quizBody.innerHTML = '<div class="loading">🧠 AI is generating questions...</div>';
        quizModal.classList.remove('hidden');

        try {
            const apiKey = process.env.GEMINI_API_KEY;
            if (!apiKey || apiKey === 'undefined' || apiKey === '') {
                throw new Error('Gemini API Key is missing or invalid. Please add it in the Settings menu.');
            }

            const ai = new GoogleGenAI({ apiKey });
            const prompt = `Generate 3 multiple-choice practice questions for a student studying "${examTask.name}" (Category: ${examTask.category}). 
            Return the response as a JSON array of objects, each with "question", "options" (array of 4 strings), and "correctIndex" (0-3).`;

            const response = await ai.models.generateContent({
                model: "gemini-3.1-flash-lite-preview",
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                question: { type: Type.STRING },
                                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                correctIndex: { type: Type.INTEGER }
                            },
                            required: ["question", "options", "correctIndex"]
                        }
                    }
                }
            });

            if (!response.text) {
                throw new Error('AI returned an empty response.');
            }

            const quiz = JSON.parse(response.text);
            
            quizBody.innerHTML = quiz.map((q, i) => `
                <div class="quiz-q" data-correct="${q.correctIndex}">
                    <p><strong>Q${i+1}:</strong> ${q.question}</p>
                    <div class="quiz-options">
                        ${q.options.map((opt, oi) => `<button class="quiz-opt" onclick="checkAnswer(this, ${oi})">${opt}</button>`).join('')}
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Quiz Gen Error:', error);
            quizBody.innerHTML = '<p class="error">Failed to generate quiz. Please try again.</p>';
        }
    });

    window.checkAnswer = (btn, index) => {
        const parent = btn.closest('.quiz-q');
        const correct = parseInt(parent.dataset.correct);
        const options = parent.querySelectorAll('.quiz-opt');
        
        options.forEach(opt => opt.disabled = true);
        
        if (index === correct) {
            btn.classList.add('correct');
        } else {
            btn.classList.add('wrong');
            options[correct].classList.add('correct');
        }
    };

    const closeQuizBtn = document.getElementById('close-quiz-btn');
    if (closeQuizBtn) {
        closeQuizBtn.addEventListener('click', () => {
            document.getElementById('quiz-modal').classList.add('hidden');
        });
    }

    document.getElementById('ai-study-tips-btn').addEventListener('click', () => {
        aiMenu.classList.add('hidden');
        const tips = [
            "Use the Pomodoro technique: 25 mins focus, 5 mins break.",
            "Try the Feynman Technique: Explain the concept to a 5-year-old.",
            "Active Recall: Test yourself instead of re-reading notes.",
            "Spaced Repetition: Review at increasing intervals (1 day, 3 days, 1 week)."
        ];
        alert(`AI Study Tip: ${tips[Math.floor(Math.random() * tips.length)]}`);
    });
});
