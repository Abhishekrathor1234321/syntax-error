import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./CoursePage.css";

// 👈 Apna Google Drive notes folder link yahan daalna
const CS_GENAI_NOTES_LINK = "https://drive.google.com/drive/folders/1zhHprNVY1votGLBSrlEO8cYXHAdEiM1f";

// 👈 Har lecture ke videoId me YouTube video ID (ya full link) daalna
// Khali chhodoge to "Video Coming Soon" dikhega
const courseData = {
  "CS Fundamentals + GenAI Placement Ready Course": {
    title: "CS Fundamentals + GenAI Placement Ready Course",
    instructor: "Karina Sharma [Infosys-DSE]",
    sections: [
      {
        title: "🗄️ Section 1 — DBMS",
        lectures: [
          { id: 1, title: "DBMS — Part 1", videoId: "-AVkAFCB9yE", duration: "" },
          { id: 2, title: "DBMS — Part 2", videoId: "qOylUHEdOzc", duration: "" },
        ]
      },
      {
        title: "🧩 Section 2 — OOPs Concepts",
        lectures: [
          { id: 3, title: "OOPs — Part 1", videoId: "AmXCxd5N9UQ", duration: "" },
          { id: 4, title: "OOPs — Part 2", videoId: "y48-cjrDey0", duration: "" },
        ]
      },
      {
        title: "🤖 Section 3 — Generative AI",
        lectures: [
          { id: 5, title: "Generative AI — Part 1", videoId: "_I4_dIZjcRs", duration: "" },
          { id: 6, title: "Generative AI — Part 2", videoId: "tWfAdclOGc4", duration: "" },
        ]
      },
      {
        title: "🧠 Section 4 — Operating System",
        lectures: [
          { id: 7, title: "Operating System", videoId: "bnPBSrle5sU", duration: "" },
        ]
      },
      {
        title: "🚀 Section 5 — Computer Network",
        lectures: [
          { id: 8, title: "Computer Network", videoId: "u1Kfzud_aPY", duration: "" },
        ]
      }
    ]
  }
};

// Read saved progress from this browser
const loadProgress = (key) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

function CSGenAICoursePage() {
  const { courseTitle } = useParams();
  const navigate = useNavigate();
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentLecture, setCurrentLecture] = useState(null);
  const [completedLectures, setCompletedLectures] = useState([]);
  const [activeSection, setActiveSection] = useState(0);

  const contentRef = useRef(null);
  // Storage key is separate for every user and course
  const progressKeyRef = useRef(null);

  const decodedTitle = decodeURIComponent(courseTitle);
  const course = courseData[decodedTitle];

  useEffect(() => {
    const checkAccess = async () => {
      const token = localStorage.getItem("token");
      if (!token) { navigate("/login"); return; }
      try {
        const res = await fetch("https://syntax-error-1xds.vercel.app/user/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          const purchased = data.user.purchasedCourses?.some(
            c => c.title === decodedTitle
          );
          if (purchased) {
            setHasAccess(true);
            progressKeyRef.current = `progress_${data.user._id || data.user.email}_${decodedTitle}`;
            setCompletedLectures(loadProgress(progressKeyRef.current));
            if (course?.sections?.[0]?.lectures?.[0]) {
              setCurrentLecture(course.sections[0].lectures[0]);
            }
          } else {
            navigate("/courses");
          }
        }
      } catch (err) {
        console.error(err);
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };
    checkAccess();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Update the list and save it
  const saveProgress = (updated) => {
    setCompletedLectures(updated);
    try {
      localStorage.setItem(progressKeyRef.current, JSON.stringify(updated));
    } catch (err) {
      console.error("Could not save progress:", err);
    }
  };

  const toggleCompleted = (lectureId) => {
    saveProgress(
      completedLectures.includes(lectureId)
        ? completedLectures.filter(id => id !== lectureId)
        : [...completedLectures, lectureId]
    );
  };

  // Used by "Next": marks complete, never unmarks
  const markCompleted = (lectureId) => {
    if (!completedLectures.includes(lectureId)) {
      saveProgress([...completedLectures, lectureId]);
    }
  };

  const getVideoId = (videoId) => {
    if (!videoId) return null;
    if (videoId.startsWith("YOUR_VIDEO")) return null;
    if (videoId.includes("youtu.be/")) return videoId.split("youtu.be/")[1].split("?")[0];
    if (videoId.includes("watch?v=")) return videoId.split("watch?v=")[1].split("&")[0];
    return videoId;
  };

  const totalLectures = course?.sections?.reduce((acc, s) => acc + s.lectures.length, 0) || 0;
  const progress = totalLectures ? Math.round((completedLectures.length / totalLectures) * 100) : 0;
  const allLectures = course?.sections?.flatMap(s => s.lectures) || [];
  const currentIndex = allLectures.findIndex(l => l.id === currentLecture?.id);

  if (loading) return <div className="cp-loading">⏳ Loading...</div>;
  if (!hasAccess || !course) return null;

  return (
    <div className="cp-wrapper">

      {/* Top Bar */}
      <div className="cp-topbar">
        <button onClick={() => navigate("/dashboard")} className="cp-back">
          ← Dashboard
        </button>
        <h2 className="cp-topbar-title">{course.title}</h2>
        <div className="cp-progress-wrap">
          <div className="cp-progress-bar">
            <div className="cp-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="cp-progress-text">{progress}% Complete</span>
        </div>
      </div>

      <div className="cp-main">

        {/* Left — Content */}
        <div className="cp-content" ref={contentRef}>

          {/* Video Player */}
          <div className="cp-video-container">
            {getVideoId(currentLecture?.videoId) ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${getVideoId(currentLecture.videoId)}?rel=0&modestbranding=1&origin=https://syntaxerrorr.com`}
                title={currentLecture.title}
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                className="cp-video"
                style={{ border: "none" }}
              />
            ) : (
              <div className="cp-video-placeholder">
                <span>🎬</span>
                <p>Video Coming Soon</p>
              </div>
            )}
          </div>

          {/* Lecture Info */}
          <div className="cp-lecture-info">
            <h2 className="cp-lecture-title">{currentLecture?.title}</h2>
            <div className="cp-lecture-meta">
              <span>👩‍🏫 {course.instructor}</span>
              <span>📖 Lecture {currentIndex + 1} of {totalLectures}</span>
              <button
                className={`cp-complete-btn ${completedLectures.includes(currentLecture?.id) ? "completed" : ""}`}
                onClick={() => toggleCompleted(currentLecture?.id)}
              >
                {completedLectures.includes(currentLecture?.id) ? "✅ Completed" : "○ Mark as Complete"}
              </button>
            </div>
          </div>

          {/* Notes Section */}
          <div className="cp-notes-section">
            <div className="cp-notes-header">
              <h3>📚 Course Notes & Resources</h3>
            </div>
            <p className="cp-notes-desc">
              All lecture notes are available in our Google Drive folder.
            </p>
            {CS_GENAI_NOTES_LINK ? (
              <a
                href={CS_GENAI_NOTES_LINK}
                target="_blank"
                rel="noreferrer"
                className="cp-notes-btn"
              >
                📂 Open Notes Folder — All PDFs
              </a>
            ) : (
              <span className="cp-notes-btn" style={{ opacity: 0.6, cursor: "not-allowed" }}>
                📂 Notes Coming Soon
              </span>
            )}
          </div>

          {/* Navigation */}
          <div className="cp-nav-btns">
            <button
              className="cp-nav-btn"
              disabled={currentIndex === 0}
              onClick={() => {
                if (currentIndex > 0) {
                  setCurrentLecture(allLectures[currentIndex - 1]);
                  scrollToTop();
                }
              }}
            >
              ← Previous
            </button>
            <span className="cp-lecture-count">
              {currentIndex + 1} / {totalLectures}
            </span>
            <button
              className="cp-nav-btn primary"
              disabled={currentIndex === allLectures.length - 1}
              onClick={() => {
                if (currentIndex < allLectures.length - 1) {
                  markCompleted(currentLecture?.id);
                  setCurrentLecture(allLectures[currentIndex + 1]);
                  scrollToTop();
                }
              }}
            >
              Next →
            </button>
          </div>
        </div>

        {/* Right — Sidebar */}
        <div className="cp-sidebar">
          <div className="cp-sidebar-header">
            <h3>📋 Course Content</h3>
            <span>{totalLectures} Lectures</span>
          </div>

          <div className="cp-progress-mini">
            <div className="cp-progress-mini-fill" style={{ width: `${progress}%` }} />
          </div>
          <p className="cp-progress-mini-text">
            {completedLectures.length}/{totalLectures} completed
          </p>

          <div className="cp-sections">
            {course.sections.map((section, sIndex) => (
              <div key={sIndex} className="cp-section">
                <button
                  className={`cp-section-header ${activeSection === sIndex ? "open" : ""}`}
                  onClick={() => setActiveSection(activeSection === sIndex ? -1 : sIndex)}
                >
                  <span>{section.title}</span>
                  <span className="cp-section-arrow">
                    {activeSection === sIndex ? "▲" : "▼"}
                  </span>
                </button>

                {activeSection === sIndex && (
                  <div className="cp-lectures">
                    {section.lectures.map((lecture) => (
                      <button
                        key={lecture.id}
                        className={`cp-lecture-item 
                          ${currentLecture?.id === lecture.id ? "active" : ""} 
                          ${completedLectures.includes(lecture.id) ? "done" : ""}`}
                        onClick={() => {
                          setCurrentLecture(lecture);
                          scrollToTop();
                        }}
                      >
                        <span className="cp-lecture-icon">
                          {completedLectures.includes(lecture.id)
                            ? "✅"
                            : currentLecture?.id === lecture.id
                            ? "▶️"
                            : "○"}
                        </span>
                        <div className="cp-lecture-details">
                          <span className="cp-lecture-name">{lecture.title}</span>
                          {lecture.duration && (
                            <span className="cp-lecture-dur">⏱ {lecture.duration}</span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CSGenAICoursePage;