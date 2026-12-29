import React, { useMemo, useState } from 'react'
import './UserStats.css'
import ContentLoader from '../../components/Loader/ContentLoader'
import {
  fetchOptimizedUserData,
  isUpstreamOutage,
  processUserDataResponse,
  UPSTREAM_OUTAGE_MESSAGE
} from '../../api/OptimizedFetchData'
import {
  FaUser,
  FaChartBar,
  FaTrophy,
  FaChartLine,
  FaCalendarAlt,
  FaMedal,
  FaSearch,
  FaArrowRight,
  FaStar,
  FaGlobeAmericas,
  FaLink,
  FaLightbulb,
  FaFileAlt,
  FaCheckCircle,
  FaFire,
  FaUsers,
  FaAward,
  FaCode,
  FaRocket,
  FaBullseye,
  FaHistory
} from 'react-icons/fa'
import { MdLeaderboard } from 'react-icons/md'
import { BiTargetLock } from 'react-icons/bi'
import { AiFillTrophy, AiOutlineBarChart } from 'react-icons/ai'
import ContestRatingChart from '../../components/Charts/ContestRatingChart'
import DifficultyDoughnut from '../../components/Charts/DifficultyDoughnut'
import TopicRadarChart from '../../components/Charts/TopicRadarChart'
import SubmissionHeatmap from '../../components/Charts/SubmissionHeatmap'
import AcceptanceRateChart from '../../components/Charts/AcceptanceRateChart'
import ContestScatterChart from '../../components/Charts/ContestScatterChart'
import SolvedHistoryChart from '../../components/Charts/SolvedHistoryChart'
import { useHistory } from '../../hooks/useHistory'
import { userHistory } from '../../utils/history'
import type { UserData } from '../../types'

const sanitizeUrl = (url: string): string => {
  if (!url) return ''
  const withProtocol = url.startsWith('http') ? url : `https://${url}`
  try {
    const parsed = new URL(withProtocol)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
  } catch {
    // Not a parseable URL: drop the link rather than render a broken href.
  }
  return ''
}

function UserStats() {
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [userData, setUserData] = useState<Partial<UserData> | null>(null)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  const handleSearch = async () => {
    if (!username.trim()) {
      setError('Please enter a username')
      return
    }

    setLoading(true)
    setError('')
    setUserData(null)

    try {
      const userName = username.trim().toLowerCase()
      const backendData = await fetchOptimizedUserData(userName)
      // A missing user comes back as the bare input object; totalSolved is
      // only present when a real profile was processed. A full LeetCode
      // outage is a 502 and lands in the catch below.
      const fetchedData = processUserDataResponse({ userName }, backendData)
      if (fetchedData.totalSolved === undefined) {
        setError(
          `No LeetCode profile found for "${username.trim()}". Check the spelling, or try again if LeetCode is slow to respond.`
        )
        return
      }
      setUserData(fetchedData)
    } catch (err) {
      setError(
        isUpstreamOutage(err)
          ? UPSTREAM_OUTAGE_MESSAGE
          : 'Failed to fetch user data. Please check the username and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // LeetCode's history is returned oldest-first; the "Recent" table wants
  // newest-first, and the rating delta must compare against the chronologically
  // previous contest (the next row in this order).
  const recentContests = useMemo(() => {
    const history = userData?.contestHistory ?? []
    return [...history].sort(
      (a, b) => (b.contest?.startTime ?? 0) - (a.contest?.startTime ?? 0)
    )
  }, [userData])

  const isUnrated = (userData?.attendedContestCount ?? 0) === 0

  // Only roster members are snapshotted, so other users get an empty list
  // and the history card stays hidden.
  const history = useHistory({
    user: userData?.userName,
    enabled: Boolean(userData?.userName)
  })
  const historyPoints = useMemo(
    () => (userData?.userName ? userHistory(history, userData.userName) : []),
    [history, userData]
  )

  const handleKeyPress = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      await handleSearch()
    }
  }

  const formatValue = (
    value: number | undefined | null,
    fallback: string = 'N/A'
  ): string => {
    if (value === undefined || value === null || value === Infinity) {
      return fallback
    }
    return value.toLocaleString()
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <FaUser /> },
    { id: 'problems', label: 'Problems', icon: <FaCode /> },
    { id: 'contests', label: 'Contests', icon: <FaTrophy /> },
    { id: 'performance', label: 'Performance', icon: <FaChartLine /> },
    { id: 'activity', label: 'Activity', icon: <FaCalendarAlt /> },
    { id: 'badges', label: 'Badges & More', icon: <FaMedal /> }
  ]

  return (
    <div className="user-stats">
      <div className="user-stats__hero">
        <div className="user-stats__hero-content">
          <h1 className="user-stats__title">
            LeetCode{' '}
            <span className="user-stats__title-gradient">User Analytics</span>
          </h1>
          <p className="user-stats__subtitle">
            Discover comprehensive statistics and insights for any LeetCode user
          </p>

          <div className="user-stats__search">
            <div className="user-stats__search-wrapper">
              <span className="user-stats__search-icon">
                <FaSearch />
              </span>
              <input
                type="text"
                className="user-stats__search-input"
                placeholder="Enter LeetCode username..."
                value={username}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setUsername(e.target.value)
                }
                onKeyDown={handleKeyPress}
                disabled={loading}
                aria-label="LeetCode username"
              />
              <button
                className="user-stats__search-button"
                onClick={handleSearch}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="user-stats__search-spinner"></span>{' '}
                    Searching...
                  </>
                ) : (
                  <>
                    Search{' '}
                    <span className="user-stats__search-arrow">
                      <FaArrowRight />
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="user-stats__error" role="alert">
              <span className="user-stats__error-icon">⚠</span>
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="user-stats__hero-decoration">
          <div className="user-stats__hero-circle user-stats__hero-circle--1"></div>
          <div className="user-stats__hero-circle user-stats__hero-circle--2"></div>
        </div>
      </div>

      {loading && (
        <ContentLoader
          message="Fetching comprehensive user data..."
          variant="stats"
        />
      )}

      {userData && !loading && (
        <div className="user-stats__content">
          <div className="user-stats__profile-header">
            <div className="user-stats__profile-info">
              <h2 className="user-stats__profile-name">
                {userData.name || userData.userName}
              </h2>
              <p className="user-stats__profile-username">
                @{userData.userName}
              </p>
              {userData.starRating && (
                <div className="user-stats__profile-rating">
                  <span className="user-stats__profile-star">
                    <FaStar />
                  </span>
                  <span>{userData.starRating} Stars</span>
                </div>
              )}
            </div>

            <div className="user-stats__profile-quick-stats">
              <div className="user-stats__quick-stat">
                <span className="user-stats__quick-stat-value">
                  {formatValue(userData.totalSolved, '0')}
                </span>
                <span className="user-stats__quick-stat-label">Problems</span>
              </div>
              <div className="user-stats__quick-stat">
                <span className="user-stats__quick-stat-value">
                  {isUnrated
                    ? 'Unrated'
                    : formatValue(userData.globalContestRating, 'N/A')}
                </span>
                <span className="user-stats__quick-stat-label">Rating</span>
              </div>
              <div className="user-stats__quick-stat">
                <span className="user-stats__quick-stat-value">
                  {formatValue(userData.badgeCount, '0')}
                </span>
                <span className="user-stats__quick-stat-label">Badges</span>
              </div>
            </div>
          </div>

          <div className="user-stats__tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`user-stats__tab ${
                  activeTab === tab.id ? 'user-stats__tab--active' : ''
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="user-stats__tab-icon">{tab.icon}</span>
                <span className="user-stats__tab-label">{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="user-stats__tab-content">
            {activeTab === 'overview' && (
              <div className="user-stats__grid">
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaUser />
                    </span>{' '}
                    Profile Information
                  </h3>
                  <div className="user-stats__card-content">
                    {userData.name && (
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">Name:</span>
                        <span className="user-stats__info-value">
                          {userData.name}
                        </span>
                      </div>
                    )}
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">Username:</span>
                      <span className="user-stats__info-value">
                        {userData.userName}
                      </span>
                    </div>
                    {userData.country && (
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">Country:</span>
                        <span className="user-stats__info-value">
                          {userData.country}
                        </span>
                      </div>
                    )}
                    {userData.school && (
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">School:</span>
                        <span className="user-stats__info-value">
                          {userData.school}
                        </span>
                      </div>
                    )}
                    {userData.company && (
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">Company:</span>
                        <span className="user-stats__info-value">
                          {userData.company}
                        </span>
                      </div>
                    )}
                    {userData.jobTitle && (
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">
                          Job Title:
                        </span>
                        <span className="user-stats__info-value">
                          {userData.jobTitle}
                        </span>
                      </div>
                    )}
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">Ranking:</span>
                      <span className="user-stats__info-value">
                        {formatValue(userData.questionRanking)}
                      </span>
                    </div>
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Reputation:
                      </span>
                      <span className="user-stats__info-value">
                        {formatValue(userData.reputation, '0')}
                      </span>
                    </div>
                    {userData.starRating && (
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">
                          Star Rating:
                        </span>
                        <span className="user-stats__info-value">
                          <FaStar
                            style={{
                              color: 'var(--warning)',
                              marginRight: '4px'
                            }}
                          />{' '}
                          {userData.starRating}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaChartBar />
                    </span>{' '}
                    Quick Stats
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Total Solved:
                      </span>
                      <span className="user-stats__info-value user-stats__info-value--primary">
                        {formatValue(userData.totalSolved, '0')}
                      </span>
                    </div>
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Contest Rating:
                      </span>
                      <span className="user-stats__info-value user-stats__info-value--success">
                        {isUnrated
                          ? 'Unrated'
                          : formatValue(
                              userData.globalContestRating,
                              'Unrated'
                            )}
                      </span>
                    </div>
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Active Days:
                      </span>
                      <span className="user-stats__info-value">
                        {formatValue(userData.totalActiveDays, '0')}
                      </span>
                    </div>
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Best Streak:
                      </span>
                      <span className="user-stats__info-value">
                        {formatValue(userData.bestStreak, '0')} days
                      </span>
                    </div>
                    {userData.contestBadge && (
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">
                          Contest Badge:
                        </span>
                        <span
                          className="user-stats__info-value"
                          title={
                            userData.contestBadge.hoverText ||
                            userData.contestBadge.name
                          }
                        >
                          {userData.contestBadge.icon && (
                            <img
                              src={userData.contestBadge.icon}
                              alt={userData.contestBadge.name}
                              style={{
                                width: '20px',
                                height: '20px',
                                marginRight: '6px',
                                verticalAlign: 'middle'
                              }}
                            />
                          )}
                          {userData.contestBadge.name}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Social Media Links */}
                {(userData.githubUrl ||
                  userData.linkedinUrl ||
                  userData.twitterUrl) && (
                  <div className="user-stats__card">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaGlobeAmericas />
                      </span>{' '}
                      Social Links
                    </h3>
                    <div className="user-stats__card-content">
                      <div className="user-stats__social-links">
                        {userData.githubUrl &&
                          sanitizeUrl(userData.githubUrl) && (
                            <a
                              href={sanitizeUrl(userData.githubUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="user-stats__social-link user-stats__social-link--github"
                            >
                              <FaLink aria-hidden="true" />
                              GitHub
                            </a>
                          )}
                        {userData.linkedinUrl &&
                          sanitizeUrl(userData.linkedinUrl) && (
                            <a
                              href={sanitizeUrl(userData.linkedinUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="user-stats__social-link user-stats__social-link--linkedin"
                            >
                              <FaLink aria-hidden="true" />
                              LinkedIn
                            </a>
                          )}
                        {userData.twitterUrl &&
                          sanitizeUrl(userData.twitterUrl) && (
                            <a
                              href={sanitizeUrl(userData.twitterUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="user-stats__social-link user-stats__social-link--twitter"
                            >
                              <FaLink aria-hidden="true" />
                              Twitter
                            </a>
                          )}
                      </div>
                    </div>
                  </div>
                )}

                {userData.skillTags && userData.skillTags.length > 0 && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaLightbulb />
                      </span>{' '}
                      Skills & Expertise
                    </h3>
                    <div className="user-stats__card-content">
                      <div className="user-stats__skills">
                        {userData.skillTags.map(skill => (
                          <span key={skill} className="user-stats__skill-tag">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {userData.aboutMe && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaFileAlt />
                      </span>{' '}
                      About
                    </h3>
                    <div className="user-stats__card-content">
                      <p className="user-stats__about-text">
                        {userData.aboutMe}
                      </p>
                    </div>
                  </div>
                )}

                {userData.websites && userData.websites.length > 0 && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaLink />
                      </span>{' '}
                      Websites & Links
                    </h3>
                    <div className="user-stats__card-content">
                      <div className="user-stats__websites">
                        {userData.websites.map(website => {
                          const safeHref = sanitizeUrl(website)
                          if (!safeHref) return null
                          return (
                            <a
                              key={website}
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="user-stats__website-link"
                            >
                              {website}
                            </a>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="user-stats__card user-stats__card--wide">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaChartLine />
                    </span>{' '}
                    Problem Solving Distribution
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__progress-group">
                      <div className="user-stats__progress-item">
                        <div className="user-stats__progress-header">
                          <span className="user-stats__progress-label">
                            Easy
                          </span>
                          <span className="user-stats__progress-value">
                            {formatValue(userData.easySolved, '0')}
                          </span>
                        </div>
                        <div className="user-stats__progress-bar">
                          <div
                            className="user-stats__progress-fill user-stats__progress-fill--easy"
                            style={{
                              width: `${
                                ((userData.easySolved ?? 0) /
                                  (userData.totalSolved ?? 1)) *
                                  100 || 0
                              }%`
                            }}
                          ></div>
                        </div>
                      </div>
                      <div className="user-stats__progress-item">
                        <div className="user-stats__progress-header">
                          <span className="user-stats__progress-label">
                            Medium
                          </span>
                          <span className="user-stats__progress-value">
                            {formatValue(userData.mediumSolved, '0')}
                          </span>
                        </div>
                        <div className="user-stats__progress-bar">
                          <div
                            className="user-stats__progress-fill user-stats__progress-fill--medium"
                            style={{
                              width: `${
                                ((userData.mediumSolved ?? 0) /
                                  (userData.totalSolved ?? 1)) *
                                  100 || 0
                              }%`
                            }}
                          ></div>
                        </div>
                      </div>
                      <div className="user-stats__progress-item">
                        <div className="user-stats__progress-header">
                          <span className="user-stats__progress-label">
                            Hard
                          </span>
                          <span className="user-stats__progress-value">
                            {formatValue(userData.hardSolved, '0')}
                          </span>
                        </div>
                        <div className="user-stats__progress-bar">
                          <div
                            className="user-stats__progress-fill user-stats__progress-fill--hard"
                            style={{
                              width: `${
                                ((userData.hardSolved ?? 0) /
                                  (userData.totalSolved ?? 1)) *
                                  100 || 0
                              }%`
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'problems' && (
              <div className="user-stats__grid">
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaCheckCircle />
                    </span>{' '}
                    Total Problems
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value">
                        {formatValue(userData.totalSolved, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Problems Solved
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">🟢</span> Easy
                    Problems
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--easy">
                        {formatValue(userData.easySolved, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Easy Solved
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">🟡</span> Medium
                    Problems
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--medium">
                        {formatValue(userData.mediumSolved, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Medium Solved
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">🔴</span> Hard
                    Problems
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--hard">
                        {formatValue(userData.hardSolved, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Hard Solved
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card user-stats__card--wide">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <MdLeaderboard />
                    </span>{' '}
                    Global Ranking
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Question Ranking:
                      </span>
                      <span className="user-stats__info-value user-stats__info-value--primary">
                        {formatValue(userData.questionRanking)}
                      </span>
                    </div>
                  </div>
                </div>
                {historyPoints.length > 0 && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaChartLine />
                      </span>{' '}
                      Solved Over Time
                    </h3>
                    <div className="user-stats__card-content">
                      {historyPoints.length > 1 ? (
                        <SolvedHistoryChart points={historyPoints} />
                      ) : (
                        <p className="user-stats__info-label">
                          Tracked daily since {historyPoints[0].date}. The chart
                          appears after the next snapshot.
                        </p>
                      )}
                    </div>
                  </div>
                )}
                {userData.beatsStats && userData.beatsStats.length > 0 && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaRocket />
                      </span>{' '}
                      Performance Comparison
                    </h3>
                    <div className="user-stats__card-content">
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">
                          Easy Problems:
                        </span>
                        <span className="user-stats__info-value user-stats__info-value--success">
                          Beats{' '}
                          {userData.beatsStats
                            .find(s => s.difficulty === 'Easy')
                            ?.percentage?.toFixed(1) || 'N/A'}
                          % of users
                        </span>
                      </div>
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">
                          Medium Problems:
                        </span>
                        <span className="user-stats__info-value user-stats__info-value--primary">
                          Beats{' '}
                          {userData.beatsStats
                            .find(s => s.difficulty === 'Medium')
                            ?.percentage?.toFixed(1) || 'N/A'}
                          % of users
                        </span>
                      </div>
                      <div className="user-stats__info-item">
                        <span className="user-stats__info-label">
                          Hard Problems:
                        </span>
                        <span className="user-stats__info-value user-stats__info-value--hard">
                          Beats{' '}
                          {userData.beatsStats
                            .find(s => s.difficulty === 'Hard')
                            ?.percentage?.toFixed(1) || 'N/A'}
                          % of users
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div className="user-stats__card user-stats__card--wide">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaChartBar />
                    </span>{' '}
                    Difficulty Distribution
                  </h3>
                  <div
                    className="user-stats__card-content"
                    style={{ display: 'flex', justifyContent: 'center' }}
                  >
                    <DifficultyDoughnut
                      easySolved={userData.easySolved || 0}
                      mediumSolved={userData.mediumSolved || 0}
                      hardSolved={userData.hardSolved || 0}
                    />
                  </div>
                </div>
                <div className="user-stats__card user-stats__card--wide">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaChartLine />
                    </span>{' '}
                    Acceptance Rate by Difficulty
                  </h3>
                  <div className="user-stats__card-content">
                    <AcceptanceRateChart
                      easySolved={userData.easySolved || 0}
                      mediumSolved={userData.mediumSolved || 0}
                      hardSolved={userData.hardSolved || 0}
                      totalEasy={userData.totalEasy || 0}
                      totalMedium={userData.totalMedium || 0}
                      totalHard={userData.totalHard || 0}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'contests' && (
              <div className="user-stats__grid">
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <AiOutlineBarChart />
                    </span>{' '}
                    Contest Rating
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--contest">
                        {isUnrated
                          ? 'Unrated'
                          : formatValue(
                              userData.globalContestRating,
                              'Unrated'
                            )}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Global Rating
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaGlobeAmericas />
                    </span>{' '}
                    Global Ranking
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value">
                        {formatValue(userData.globalContestRanking)}
                      </span>
                      <span className="user-stats__big-stat-label">Rank</span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <AiFillTrophy />
                    </span>{' '}
                    Best Rank
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--success">
                        {formatValue(userData.bestContestRank)}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Best Performance
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaCalendarAlt />
                    </span>{' '}
                    Contests Attended
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value">
                        {formatValue(userData.attendedContestCount, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Total Contests
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card user-stats__card--wide">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <BiTargetLock />
                    </span>{' '}
                    Contest Performance
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__contest-grid">
                      <div className="user-stats__contest-stat user-stats__contest-stat--4q">
                        <span className="user-stats__contest-label">
                          4 Questions
                        </span>
                        <span className="user-stats__contest-value">
                          {formatValue(
                            userData.mostFourQuestionsInContest,
                            '0'
                          )}
                        </span>
                      </div>
                      <div className="user-stats__contest-stat user-stats__contest-stat--3q">
                        <span className="user-stats__contest-label">
                          3 Questions
                        </span>
                        <span className="user-stats__contest-value">
                          {formatValue(
                            userData.mostThreeQuestionsInContest,
                            '0'
                          )}
                        </span>
                      </div>
                      <div className="user-stats__contest-stat user-stats__contest-stat--2q">
                        <span className="user-stats__contest-label">
                          2 Questions
                        </span>
                        <span className="user-stats__contest-value">
                          {formatValue(userData.mostTwoQuestionsInContest, '0')}
                        </span>
                      </div>
                      <div className="user-stats__contest-stat user-stats__contest-stat--1q">
                        <span className="user-stats__contest-label">
                          1 Question
                        </span>
                        <span className="user-stats__contest-value">
                          {formatValue(userData.mostOneQuestionsInContest, '0')}
                        </span>
                      </div>
                      <div className="user-stats__contest-stat user-stats__contest-stat--0q">
                        <span className="user-stats__contest-label">
                          0 Questions
                        </span>
                        <span className="user-stats__contest-value">
                          {formatValue(
                            userData.mostZeroQuestionsInContest,
                            '0'
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                {userData.contestHistory &&
                  userData.contestHistory.length > 0 && (
                    <div className="user-stats__card user-stats__card--full">
                      <h3 className="user-stats__card-title">
                        <span className="user-stats__card-icon">
                          <FaHistory />
                        </span>{' '}
                        Recent Contest Activity
                      </h3>
                      <div className="user-stats__card-content">
                        <div className="user-stats__table-wrap">
                          <table className="user-stats__table">
                            <thead>
                              <tr>
                                <th className="is-left">Contest</th>
                                <th>Status</th>
                                <th>Rank</th>
                                <th>Solved</th>
                                <th>Rating</th>
                                <th>Trend</th>
                              </tr>
                            </thead>
                            <tbody>
                              {recentContests
                                .slice(0, 15)
                                .map((contest, index) => {
                                  const prevRating =
                                    index < recentContests.length - 1
                                      ? recentContests[index + 1].rating
                                      : contest.rating
                                  const ratingChange = contest.attended
                                    ? contest.rating - prevRating
                                    : 0
                                  const trendEmojiMap: Record<string, string> =
                                    { UP: '📈', DOWN: '📉' }
                                  const trendEmoji =
                                    trendEmojiMap[
                                      contest.trendDirection || ''
                                    ] || '➡️'
                                  return (
                                    <tr
                                      key={
                                        contest.contest?.title ||
                                        contest.contest?.startTime ||
                                        `contest-${contest.rating}-${contest.ranking}`
                                      }
                                    >
                                      <td className="is-left">
                                        <div>
                                          {contest.contest?.title || 'Contest'}
                                        </div>
                                        <div className="user-stats__table-sub">
                                          {contest.contest?.startTime &&
                                            new Date(
                                              contest.contest.startTime * 1000
                                            ).toLocaleDateString()}
                                        </div>
                                      </td>
                                      <td>
                                        {contest.attended ? (
                                          <span className="user-stats__pill user-stats__pill--success">
                                            Attended
                                          </span>
                                        ) : (
                                          <span className="user-stats__pill">
                                            Skipped
                                          </span>
                                        )}
                                      </td>
                                      <td className="is-strong">
                                        {contest.attended && contest.ranking > 0
                                          ? `#${contest.ranking.toLocaleString()}`
                                          : '-'}
                                      </td>
                                      <td>
                                        {contest.attended ? (
                                          <span>
                                            <strong>
                                              {contest.problemsSolved}
                                            </strong>
                                            /{contest.totalProblems || 4}{' '}
                                            {'⭐'.repeat(
                                              contest.problemsSolved
                                            )}
                                          </span>
                                        ) : (
                                          '-'
                                        )}
                                      </td>
                                      <td>
                                        <div className="is-strong">
                                          {contest.attended
                                            ? Math.round(contest.rating)
                                            : '-'}
                                        </div>
                                        {contest.attended &&
                                          ratingChange !== 0 && (
                                            <div
                                              className={`user-stats__delta ${
                                                ratingChange > 0
                                                  ? 'user-stats__delta--up'
                                                  : 'user-stats__delta--down'
                                              }`}
                                            >
                                              {ratingChange > 0 ? '+' : ''}
                                              {Math.round(ratingChange)}
                                            </div>
                                          )}
                                      </td>
                                      <td className="user-stats__table-emoji">
                                        {contest.attended ? trendEmoji : '-'}
                                      </td>
                                    </tr>
                                  )
                                })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                {userData.contestHistory &&
                  userData.contestHistory.length > 0 && (
                    <div className="user-stats__card user-stats__card--full">
                      <h3 className="user-stats__card-title">
                        <span className="user-stats__card-icon">
                          <FaChartLine />
                        </span>{' '}
                        Contest Rating Timeline
                      </h3>
                      <div className="user-stats__card-content">
                        <ContestRatingChart
                          contestHistory={userData.contestHistory}
                        />
                      </div>
                    </div>
                  )}
                {userData.contestHistory &&
                  userData.contestHistory.length > 0 && (
                    <div className="user-stats__card user-stats__card--full">
                      <h3 className="user-stats__card-title">
                        <span className="user-stats__card-icon">
                          <BiTargetLock />
                        </span>{' '}
                        Contest Performance Scatter
                      </h3>
                      <div className="user-stats__card-content">
                        <ContestScatterChart
                          contestHistory={userData.contestHistory}
                        />
                      </div>
                    </div>
                  )}
              </div>
            )}

            {activeTab === 'performance' && (
              <div className="user-stats__grid">
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaChartBar />
                    </span>{' '}
                    Top Percentage
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--contest">
                        {isUnrated
                          ? 'N/A'
                          : `${formatValue(userData.contestTopPercentage, 'N/A')}%`}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Top Percentile
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaUsers />
                    </span>{' '}
                    Total Participants
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value">
                        {isUnrated
                          ? 'N/A'
                          : formatValue(userData.totalParticipants, 'N/A')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Contest Pool
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaRocket />
                    </span>{' '}
                    Average Ranking
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value">
                        {formatValue(userData.averageContestRanking, 'N/A')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Average Rank
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card user-stats__card--wide">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaBullseye />
                    </span>{' '}
                    Problem Completion Stats
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Easy ({formatValue(userData.easySolved, '0')} /{' '}
                        {formatValue(userData.totalEasy, '0')}):
                      </span>
                      <span className="user-stats__info-value user-stats__info-value--success">
                        {(userData.totalEasy ?? 0) > 0
                          ? (
                              ((userData.easySolved ?? 0) /
                                (userData.totalEasy ?? 1)) *
                              100
                            ).toFixed(1)
                          : '0'}
                        %
                      </span>
                    </div>
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Medium ({formatValue(userData.mediumSolved, '0')} /{' '}
                        {formatValue(userData.totalMedium, '0')}):
                      </span>
                      <span className="user-stats__info-value">
                        {(userData.totalMedium ?? 0) > 0
                          ? (
                              ((userData.mediumSolved ?? 0) /
                                (userData.totalMedium ?? 1)) *
                              100
                            ).toFixed(1)
                          : '0'}
                        %
                      </span>
                    </div>
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Hard ({formatValue(userData.hardSolved, '0')} /{' '}
                        {formatValue(userData.totalHard, '0')}):
                      </span>
                      <span className="user-stats__info-value">
                        {(userData.totalHard ?? 0) > 0
                          ? (
                              ((userData.hardSolved ?? 0) /
                                (userData.totalHard ?? 1)) *
                              100
                            ).toFixed(1)
                          : '0'}
                        %
                      </span>
                    </div>
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Total ({formatValue(userData.totalSolved, '0')} /{' '}
                        {formatValue(userData.totalQuestions, '0')}):
                      </span>
                      <span className="user-stats__info-value user-stats__info-value--primary">
                        {(userData.totalQuestions ?? 0) > 0
                          ? (
                              ((userData.totalSolved ?? 0) /
                                (userData.totalQuestions ?? 1)) *
                              100
                            ).toFixed(1)
                          : '0'}
                        %
                      </span>
                    </div>
                  </div>
                </div>
                {userData.tagProblemCounts && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaChartLine />
                      </span>{' '}
                      Topic Proficiency Radar
                    </h3>
                    <div className="user-stats__card-content">
                      <TopicRadarChart
                        tagProblemCounts={userData.tagProblemCounts}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="user-stats__grid">
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaFire />
                    </span>{' '}
                    Best Streak
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--streak">
                        {formatValue(userData.bestStreak, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">Days</span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaCalendarAlt />
                    </span>{' '}
                    Active Days
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value">
                        {formatValue(userData.totalActiveDays, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">
                        Days Active
                      </span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaStar />
                    </span>{' '}
                    Reputation
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value">
                        {formatValue(userData.reputation, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">Points</span>
                    </div>
                  </div>
                </div>
                <div className="user-stats__card">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaAward />
                    </span>{' '}
                    Total Badges
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__big-stat">
                      <span className="user-stats__big-stat-value user-stats__big-stat-value--badge">
                        {formatValue(userData.badgeCount, '0')}
                      </span>
                      <span className="user-stats__big-stat-label">Earned</span>
                    </div>
                  </div>
                </div>
                {userData.submissionCalendar &&
                  Object.keys(userData.submissionCalendar).length > 0 && (
                    <div className="user-stats__card user-stats__card--full">
                      <h3 className="user-stats__card-title">
                        <span className="user-stats__card-icon">
                          <FaCalendarAlt />
                        </span>{' '}
                        Submission Heatmap
                      </h3>
                      <div className="user-stats__card-content">
                        <SubmissionHeatmap
                          submissionCalendar={userData.submissionCalendar}
                        />
                      </div>
                    </div>
                  )}
              </div>
            )}

            {activeTab === 'badges' && (
              <div className="user-stats__grid">
                <div className="user-stats__card user-stats__card--wide">
                  <h3 className="user-stats__card-title">
                    <span className="user-stats__card-icon">
                      <FaMedal />
                    </span>{' '}
                    Badge Summary
                  </h3>
                  <div className="user-stats__card-content">
                    <div className="user-stats__info-item">
                      <span className="user-stats__info-label">
                        Total Badges:
                      </span>
                      <span className="user-stats__info-value user-stats__info-value--primary">
                        {formatValue(userData.badgeCount, '0')}
                      </span>
                    </div>
                    {(userData.badgeCount ?? 0) > 0 && (
                      <p className="user-stats__badge-note">
                        This user has earned {userData.badgeCount} badge
                        {userData.badgeCount === 1 ? '' : 's'} for their
                        achievements on LeetCode!
                      </p>
                    )}
                  </div>
                </div>
                {userData.starRating && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaStar />
                      </span>{' '}
                      Star Rating
                    </h3>
                    <div className="user-stats__card-content">
                      <div className="user-stats__star-display">
                        <span className="user-stats__star-value">
                          {userData.starRating}
                        </span>
                        <div className="user-stats__star-icons">
                          {Array.from({ length: 5 }, (_, i) => i + 1).map(
                            starNum => (
                              <span
                                key={`star-${starNum}`}
                                className={`user-stats__star-icon ${starNum <= Math.floor(userData.starRating!) ? 'user-stats__star-icon--filled' : ''}`}
                              >
                                <FaStar />
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {userData.badges && userData.badges.length > 0 && (
                  <div className="user-stats__card user-stats__card--wide">
                    <h3 className="user-stats__card-title">
                      <span className="user-stats__card-icon">
                        <FaAward />
                      </span>{' '}
                      Earned Badges ({userData.badges.length})
                    </h3>
                    <div className="user-stats__card-content">
                      <div className="user-stats__badges-grid">
                        {userData.badges.map(badge => {
                          const badgeIcon =
                            badge.medal?.config?.iconGif || badge.icon
                          const badgeTooltip =
                            badge.hoverText || badge.displayName || badge.name
                          return (
                            <div
                              key={badge.id}
                              className="user-stats__badge-item"
                              title={badgeTooltip}
                              style={{ cursor: 'help' }}
                            >
                              {badgeIcon && (
                                <div className="user-stats__badge-icon-wrapper">
                                  <img
                                    src={badgeIcon}
                                    alt={badge.displayName || badge.name}
                                    className="user-stats__badge-icon-img"
                                    onError={(
                                      e: React.SyntheticEvent<HTMLImageElement>
                                    ) => {
                                      if (
                                        badge.icon &&
                                        (e.target as HTMLImageElement).src !==
                                          badge.icon
                                      ) {
                                        ;(e.target as HTMLImageElement).src =
                                          badge.icon
                                      }
                                    }}
                                  />
                                </div>
                              )}
                              <div className="user-stats__badge-details">
                                <h4 className="user-stats__badge-name">
                                  {badge.displayName || badge.name}
                                </h4>
                                {badge.shortName &&
                                  badge.shortName !== badge.displayName && (
                                    <span className="user-stats__badge-category">
                                      {badge.shortName}
                                    </span>
                                  )}
                                {badge.hoverText && (
                                  <p
                                    style={{
                                      fontSize: '0.75em',
                                      color: 'var(--text-2)',
                                      marginTop: '4px',
                                      lineHeight: '1.3'
                                    }}
                                  >
                                    {badge.hoverText}
                                  </p>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
                {userData.upcomingBadges &&
                  userData.upcomingBadges.length > 0 && (
                    <div className="user-stats__card user-stats__card--wide">
                      <h3 className="user-stats__card-title">
                        <span className="user-stats__card-icon">
                          <FaBullseye />
                        </span>{' '}
                        Upcoming Badges ({userData.upcomingBadges.length})
                      </h3>
                      <div className="user-stats__card-content">
                        <div className="user-stats__upcoming-list">
                          {userData.upcomingBadges.map(badge => {
                            const progress = badge.progress ?? 0
                            const tier =
                              progress >= 80
                                ? 'user-stats__progress--high'
                                : progress >= 50
                                  ? 'user-stats__progress--mid'
                                  : ''
                            return (
                              <div
                                key={badge.name || badge.id}
                                className="user-stats__upcoming-item"
                              >
                                <div className="user-stats__upcoming-head">
                                  {badge.icon && (
                                    <img
                                      src={badge.icon}
                                      alt=""
                                      className="user-stats__upcoming-icon"
                                    />
                                  )}
                                  <div className="user-stats__upcoming-meta">
                                    <div className="user-stats__upcoming-name">
                                      {badge.name}
                                    </div>
                                    <div className="user-stats__upcoming-progress-label">
                                      Progress: {progress}%
                                    </div>
                                  </div>
                                </div>
                                <div
                                  className={`user-stats__progress ${tier}`}
                                  role="progressbar"
                                  aria-valuenow={progress}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-label={`${badge.name} progress`}
                                >
                                  <div
                                    className="user-stats__progress-fill"
                                    style={{ width: `${progress}%` }}
                                  />
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default UserStats
