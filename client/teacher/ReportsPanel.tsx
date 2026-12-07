import type { ActivityResult, ManagedStudentProfile } from '../../shared/contracts'
import { Art } from '../components'
import { generateReport } from '../report'

export function ReportsPanel({ reportId, history, profiles, error, select, activityTitle }: {
  reportId: string; history?: ActivityResult[]; profiles?: ManagedStudentProfile[]; error: string
  select: (id: string) => void; activityTitle: (id: string) => string
}) {
  const report = history && generateReport(reportId, history)
  return <section className="report">
      <h1>Learning Reports</h1>
      <label>Student <select value={reportId} onChange={event => select(event.target.value)}>
        <option value="">Choose student</option>{profiles?.map(profile =>
          <option key={profile.studentId} value={profile.studentId}>{profile.displayName}{profile.archivedAt && ' (Archived)'}</option>)}
      </select></label>
      {reportId && !history && !error && <p role="status">Loading report…</p>}
      {history && report && <>
        <div className="metrics">
          <div className="metric"><Art path="icons/attempts.svg" /><strong>{report.attempts}</strong>Attempts</div>
          <div className="metric"><Art path="icons/average-score.svg" /><strong>{report.averageScorePercentage === null ? 'N/A' : report.averageScorePercentage.toFixed(1) + '%'}</strong>Average Score</div>
          <div className="metric"><Art path="icons/total-points.svg" /><strong>{report.totalPoints}</strong>Total Points</div>
        </div>
        <div className="history"><h2>Activity History</h2>
          {history.length === 0 ? <p>No synchronized attempts yet.</p> :
          <table><thead><tr><th>Activity</th><th>Score</th><th>Points</th><th>Date</th></tr></thead>
            <tbody>{history.map(result => <tr key={result.attemptId}><td>{activityTitle(result.activityId)}</td>
              <td>{result.score}/{result.maxScore}</td><td>{result.pointsEarned}</td><td>{new Date(result.completionTime).toLocaleString()}</td></tr>)}</tbody>
          </table>}</div>
      </>}
    </section>
}
