import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

const vi = {
  appTitle: 'Giải Pickleball', home: 'Trang chủ', public: 'Công khai', organizer: 'Ban tổ chức',
  login: 'Đăng nhập', logout: 'Đăng xuất', email: 'Email', password: 'Mật khẩu',
  loading: 'Đang tải...', notOrganizer: 'Bạn không phải ban tổ chức của giải này',
  tournament: 'Giải đấu', tournamentName: 'Tên giải đấu', createTournament: 'Tạo giải đấu',
  newQr: 'Hãy nhờ ban tổ chức cấp mã QR mới', enterPin: 'Nhập mã PIN', continue: 'Tiếp tục',
  pickMatch: 'Chọn trận để chấm điểm', otherMatch: 'Chọn trận khác', noMatchOnCourt: 'Chưa có trận nào được xếp cho sân này', nextMatch: 'Trận tiếp theo trên sân này',
  noMatch: 'Không tìm thấy trận đấu', back: 'Quay lại',
  // scoring
  whoServesFirst: 'Đội nào giao bóng trước?',
  whoServesPlayer: 'Ai giao bóng đầu tiên? (đứng ô phải)', whoReceivesPlayer: 'Ai đỡ bóng đầu tiên? (đứng ô phải)',
  serveLine: 'Giao: {server} ({box}) → Đỡ: {receiver}', boxRight: 'ô phải', boxLeft: 'ô trái', posLine: 'Phải: {right} · Trái: {left}',
  confirmMoveTeam: 'Chuyển đội sẽ tạo lại toàn bộ trận vòng bảng. Tiếp tục?', dragHint: 'Kéo thả đội để đổi bảng', groupCount: 'Số bảng', teamsCount: '{n} đội', dropHere: 'Thả đội vào đây', ungrouped: 'Chưa xếp bảng', rallyWon: '{team} thắng rally', undo: 'Hoàn tác',
  switchSides: 'ĐỔI SÂN', serving: 'Đang giao bóng', waitingConfirm: 'Chờ ban tổ chức xác nhận',
  pickWinner: 'Đội thắng:', cancel: 'Hủy',
  confirmSpecial: 'Xác nhận {result}: {team} thắng?',
  res_normal: 'Bình thường', res_forfeit: 'Bỏ cuộc', res_retired: 'Rút lui', res_no_show: 'Vắng mặt',
  st_scheduled: 'Chưa đấu', st_called: 'Đã gọi', st_live: 'Đang đấu', st_finished: 'Đã xong', st_confirmed: 'Đã xác nhận',
  // tabs
  tab_courts: 'Bảng sân', tab_matches: 'Trận đấu', tab_setup: 'Thiết lập', tab_standings: 'Xếp hạng & Nhánh đấu', tab_referees: 'Trọng tài',
  pub_live: 'Trực tiếp', pub_schedule: 'Lịch đấu', pub_groups: 'Bảng đấu', pub_brackets: 'Nhánh đấu',
  searchPlaceholder: 'Tìm tên đội / vận động viên', myMatches: 'Trận của tôi', nothingFound: 'Không tìm thấy',
  lastResults: 'Kết quả gần nhất',
  // courts board / matches
  tvView_courts: 'Sân đang đấu', tvView_standings: 'Bảng xếp hạng', tvView_brackets: 'Nhánh đấu', tvView_upnext: 'Trận tiếp theo', tvPaused: 'Tạm dừng', tvInterval: 'Thời gian mỗi slide', tvPause: 'Dừng', tvPlay: 'Chạy',
  idle: 'Sân trống', noCurrent: 'Chưa có trận', next: 'Tiếp theo', courtQueue: 'Hàng chờ', moveUp: 'Lên', moveDown: 'Xuống', playNext: 'Đánh trước', delay: 'Hoãn', unassign: 'Bỏ khỏi sân', assignMatch: 'Xếp trận...',
  takeOver: 'Chấm điểm thay', override: 'Sửa điểm', reason: 'Lý do', save: 'Lưu',
  allStages: 'Tất cả giai đoạn', allGroups: 'Tất cả bảng', allStatuses: 'Mọi trạng thái', allCourts: 'Tất cả sân', noCourt: 'Chưa có sân',
  confirmAllFinished: 'Xác nhận tất cả trận đã xong', match: 'Trận', court: 'Sân', status: 'Trạng thái', score: 'Điểm',
  confirm: 'Xác nhận', reopen: 'Mở lại', log: 'Nhật ký',
  // setup
  courts: 'Sân', courtName: 'Tên sân', add: 'Thêm', delete: 'Xóa', confirmDelete: 'Xóa mục này?',
  teams: 'Đội', team: 'Đội', teamCode: 'Mã đội', edit: 'Sửa', errPlayersRequired: 'Cần nhập tên 2 VĐV', msgTeamUpdated: 'Đã cập nhật đội', player1: 'VĐV 1', player2: 'VĐV 2',
  pasteHint: 'Dán từ Excel: VĐV 1 | VĐV 2 (phân tách bằng Tab)',
  headerSkipped: 'Bỏ qua dòng tiêu đề: {line}',
  pasteSummary: '{ok} đội hợp lệ, {bad} dòng lỗi', importTeams: 'Nhập các đội',
  stages: 'Giai đoạn', groupStage: 'Vòng bảng', topN: 'Top N mỗi bảng', createDefaultStages: 'Tạo giai đoạn mặc định',
  pointsTo: 'Tới', winBy: 'Hơn', cap: 'Chạm',
  groups: 'Bảng', shuffle: 'Chia bảng ngẫu nhiên', generateMatches: 'Tạo trận vòng bảng',
  errStarted: 'Đã có trận bắt đầu, không thể thay đổi',
  confirmRegroup: 'Chia lại bảng sẽ xóa các trận hiện có. Tiếp tục?',
  confirmRegenerate: 'Sẽ xóa các trận vòng bảng hiện có. Tiếp tục?',
  advancement: 'Vào vòng trong', generateBrackets: 'Tạo nhánh đấu (xem trước)', closeGroupStage: 'Kết thúc vòng bảng', closed: 'Đã kết thúc vòng bảng',
  errNotAllConfirmed: 'Mọi trận vòng bảng phải được xác nhận trước',
  errNeedsDecision: 'Còn đội đồng hạng cần ban tổ chức quyết định thứ tự',
  // standings
  colPShort: 'Tr', colWShort: 'T', colLShort: 'B', colP: 'Trận', colW: 'Thắng', colL: 'Thua', colPF: 'Ghi', colPA: 'Thủng',
  tbH2h: 'Đối đầu', tbManual: 'Bốc thăm', tbNeedsDecision: 'Cần bốc thăm',
  saveOrder: 'Lưu thứ tự', clearManual: 'Xóa thứ tự thủ công', noBracket: 'Chưa có nhánh đấu',
  slotGroupRank: '{rank} {group}', slotWinner: 'Thắng {label}',
  presetItvtg: 'Thể thức ITVTG (5 bảng)', slotBest: '{rank} tốt nhất', slotBestK: '{rank} tốt thứ {k}',
  drawTitle: 'Bốc thăm cặp đấu', drawRandom: 'Bốc thăm ngẫu nhiên', msgDrawDone: 'Đã cập nhật cặp đấu',
  errBadTemplate: 'Sơ đồ thi đấu không khớp các bảng hiện có ({token})',
  // referees tab
  vs: 'gặp', showMore: 'Xem thêm {n} trận', showLess: 'Thu gọn', tv: 'TV', diffCol: '+/-', pinLabel: 'PIN: {pin}', retry: 'Thử lại',
  ev_start: 'bắt đầu', ev_rally: 'rally', ev_undo: 'hoàn tác', ev_special: 'kết quả đặc biệt', ev_override: 'sửa điểm', ev_confirm: 'xác nhận', ev_reopen: 'mở lại',
  pinOptional: 'PIN (tùy chọn)', hours: 'Giờ', label: 'Nhãn', createKey: 'Tạo mã', revoke: 'Thu hồi',
  tokRevoked: 'Đã thu hồi', tokExpired: 'Hết hạn', tokClaimed: 'Đã dùng', tokNotClaimed: 'Chưa dùng',
  shownOnce: 'Mã chỉ hiển thị một lần', refQrSubtitle: 'Quét để chấm điểm', print: 'In', printCourtQrs: 'In QR các sân',
  rank_1: 'Nhất', rank_2: 'Nhì', rank_3: 'Ba', rank_4: 'Tư', rankN: 'Hạng {n}',
  notFound: 'Không tìm thấy trang này', shortLink: 'Đường dẫn ngắn', slugInvalid: 'Chỉ dùng chữ thường, số và dấu gạch ngang (2–40 ký tự)', copy: 'Sao chép', copied: 'Đã sao chép',
  urlHints: 'TV: {tv} · Sân: {court}', courtUrlExample: 'san-1',
  printIdNote: 'Mã QR in dùng ID cố định nên vẫn hoạt động khi đổi tên sân hoặc đường dẫn.',
  date: 'Ngày', wordmark: 'Pickleball', tournaments: 'Giải đấu', tournamentsSub: 'Chọn giải để xem lịch đấu và tỉ số trực tiếp', noTournaments: 'Chưa có giải đấu nào',
  eyebrowCourt: 'Sân', eyebrowRef: 'Trọng tài', scoreCallHint: 'điểm giao – điểm nhận – người giao', rallyWonShort: 'thắng rally',
  round_final: 'Chung kết', round_sf: 'Bán kết', round_qf: 'Tứ kết', round_n: 'Vòng {n}',
  idleFor: 'Trống {min} phút', server: 'Người giao', upNext: 'Sắp diễn ra', groupN: 'Bảng {name}', myMatchesCount: '{n} trận',
  setupTournamentDesc: 'Tên và ngày diễn ra giải đấu.', setupCourtsDesc: 'Thêm, đổi tên và sắp xếp thứ tự các sân.',
  setupTeamsDesc: 'Thêm từng đội hoặc dán danh sách từ Excel.', setupStagesDesc: 'Vòng bảng và các series loại trực tiếp, cùng luật chơi.',
  setupGroupsDesc: 'Chia bảng rồi tạo lịch các trận vòng bảng.', setupAdvDesc: 'Tạo nhánh đấu và kết thúc vòng bảng.',
  sectionCount: '{n} trận', sec_now: 'Đang đấu', sec_upcoming: 'Sắp tới', sec_done: 'Đã xong', sec_noCourt: 'Chưa xếp sân',
  by_order: 'Thứ tự', by_court: 'Theo sân', by_team: 'Theo đội', by_group: 'Theo bảng',
  f_court: 'Sân', f_team: 'Đội', f_group: 'Bảng / vòng', all: 'Tất cả', clearFilters: 'Xóa lọc',
  groupsMatches: 'Bảng đấu & trận', activeKeys: '{n} mã đang hoạt động', navMenu: 'Menu',
  champion: 'VÔ ĐỊCH', tvView_champions: 'Nhà vô địch',
  copyLink: 'Sao chép liên kết', share: 'Chia sẻ',
  linkWarning: 'Ai có liên kết này (và PIN) đều chấm điểm được sân này — chỉ gửi cho trọng tài.',
  errWrongPin: 'Sai mã PIN', errReasonRequired: 'Cần nhập lý do',
  errOtherDevice: 'Mã này đang dùng trên thiết bị khác — nhờ ban tổ chức cấp mã mới',
  errNotClaimed: 'Mã chưa được kích hoạt — quét lại QR', errNotYourCourt: 'Trận này không thuộc sân của bạn',
  errOrgOnly: 'Chỉ ban tổ chức được làm việc này', errReopenFirst: 'Trận đã xác nhận — hãy mở lại trước',
  errDownstreamStarted: 'Trận vòng sau đã bắt đầu — không thể mở lại', errAlreadyStarted: 'Trận đã bắt đầu',
  errNotFinished: 'Chỉ xác nhận được trận đã xong', errNothingToUndo: 'Không có gì để hoàn tác',
  errTeamsNotSet: 'Chưa đủ hai đội', errPinFormat: 'PIN phải gồm 4–6 chữ số',
  tvNoUpNext: 'Chưa có trận chờ', confirmCloseGroup: 'Kết thúc vòng bảng và điền đội vào nhánh đấu? Nhánh đấu sẽ được tạo lại (bốc thăm play-off làm lại).',
  confirmAllPrompt: 'Xác nhận {n} trận đã xong?', msgConfirmedN: 'Đã xác nhận {n} trận', confirmRevoke: 'Thu hồi mã này? Trọng tài dùng mã này sẽ không chấm điểm được nữa.',
  ruleFinalHint: 'Bán kết & chung kết: chạm {to} (đổi sân ở {sw})',
  errSlugTaken: 'Đường dẫn ngắn đã được dùng', errNotLive: 'Trận chưa bắt đầu',
  kind_round_robin: 'Vòng tròn', kind_knockout: 'Loại trực tiếp',
  msgTeamsImported: 'Đã nhập {n} đội', msgTeamAdded: 'Đã thêm đội', msgStagesCreated: 'Đã tạo các giai đoạn',
  msgGroupsSplit: 'Đã chia {n} bảng', msgMatchesCreated: 'Đã tạo {n} trận vòng bảng', msgBracketsCreated: 'Đã tạo nhánh đấu',
  msgGroupClosed: 'Đã kết thúc vòng bảng, nhánh đấu đã cập nhật', saved: 'Đã lưu', copyFailed: 'Không sao chép được — hãy chọn và sao chép thủ công', msgKeyCreated: 'Đã tạo mã trọng tài',
} as const

type Key = keyof typeof vi

const en: Record<Key, string> = {
  appTitle: 'Pickleball Tournament', home: 'Home', public: 'Public', organizer: 'Organizer',
  login: 'Log in', logout: 'Log out', email: 'Email', password: 'Password',
  loading: 'Loading...', notOrganizer: 'You are not an organizer of this tournament',
  tournament: 'Tournament', tournamentName: 'Tournament name', createTournament: 'Create tournament',
  newQr: 'Ask the organizer for a new QR', enterPin: 'Enter PIN', continue: 'Continue',
  pickMatch: 'Pick a match to score', otherMatch: 'Pick another match', noMatchOnCourt: 'No match assigned to this court yet', nextMatch: 'Next match on this court',
  noMatch: 'Match not found', back: 'Back',
  whoServesFirst: 'Who serves first?',
  whoServesPlayer: 'Who serves first? (stands in the right box)', whoReceivesPlayer: 'Who receives first? (stands in the right box)',
  serveLine: 'Serve: {server} ({box}) → Receive: {receiver}', boxRight: 'right box', boxLeft: 'left box', posLine: 'Right: {right} · Left: {left}',
  confirmMoveTeam: 'Moving a team regenerates all group matches. Continue?', dragHint: 'Drag teams to change group', groupCount: 'Groups', teamsCount: '{n} teams', dropHere: 'Drop a team here', ungrouped: 'No group', rallyWon: '{team} wins rally', undo: 'Undo',
  switchSides: 'SWITCH SIDES', serving: 'Serving', waitingConfirm: 'Waiting for organizer confirmation',
  pickWinner: 'Winner:', cancel: 'Cancel',
  confirmSpecial: 'Confirm {result}: {team} wins?',
  res_normal: 'Normal', res_forfeit: 'Forfeit', res_retired: 'Retired', res_no_show: 'No-show',
  st_scheduled: 'Scheduled', st_called: 'Called', st_live: 'Live', st_finished: 'Finished', st_confirmed: 'Confirmed',
  tab_courts: 'Courts', tab_matches: 'Matches', tab_setup: 'Setup', tab_standings: 'Standings & Brackets', tab_referees: 'Referees',
  pub_live: 'Live', pub_schedule: 'Schedule', pub_groups: 'Groups', pub_brackets: 'Brackets',
  searchPlaceholder: 'Search team / player', myMatches: 'My matches', nothingFound: 'Nothing found',
  lastResults: 'Last results',
  tvView_courts: 'Live courts', tvView_standings: 'Standings', tvView_brackets: 'Brackets', tvView_upnext: 'Up next', tvPaused: 'Paused', tvInterval: 'Slide duration', tvPause: 'Pause', tvPlay: 'Play',
  idle: 'Idle', noCurrent: 'No match', next: 'Next', courtQueue: 'Queue', moveUp: 'Move up', moveDown: 'Move down', playNext: 'Play next', delay: 'Delay', unassign: 'Remove from court', assignMatch: 'Assign match...',
  takeOver: 'Take over scoring', override: 'Override score', reason: 'Reason', save: 'Save',
  allStages: 'All stages', allGroups: 'All groups', allStatuses: 'All statuses', allCourts: 'All courts', noCourt: 'No court',
  confirmAllFinished: 'Confirm all finished', match: 'Match', court: 'Court', status: 'Status', score: 'Score',
  confirm: 'Confirm', reopen: 'Reopen', log: 'Log',
  courts: 'Courts', courtName: 'Court name', add: 'Add', delete: 'Delete', confirmDelete: 'Delete this item?',
  teams: 'Teams', team: 'Team', teamCode: 'Team code', edit: 'Edit', errPlayersRequired: 'Both player names are required', msgTeamUpdated: 'Team updated', player1: 'Player 1', player2: 'Player 2',
  headerSkipped: 'Skipped header line: {line}',
  pasteHint: 'Paste from Excel: Player 1 | Player 2 (tab-separated)',
  pasteSummary: '{ok} valid teams, {bad} bad lines', importTeams: 'Import teams',
  stages: 'Stages', groupStage: 'Group stage', topN: 'Top N per group', createDefaultStages: 'Create default stages',
  pointsTo: 'To', winBy: 'Win by', cap: 'Cap',
  groups: 'Groups', shuffle: 'Random split', generateMatches: 'Generate group matches',
  errStarted: 'Matches have already started, cannot change',
  confirmRegroup: 'Regrouping deletes the existing matches. Continue?',
  confirmRegenerate: 'This deletes the existing group matches. Continue?',
  advancement: 'Advancement', generateBrackets: 'Generate brackets (preview)', closeGroupStage: 'Close group stage', closed: 'Group stage closed',
  errNotAllConfirmed: 'Every group match must be confirmed first',
  errNeedsDecision: 'Some tied teams need a manual order decision',
  colPShort: 'P', colWShort: 'W', colLShort: 'L', colP: 'P', colW: 'W', colL: 'L', colPF: 'PF', colPA: 'PA',
  tbH2h: 'Head-to-head', tbManual: 'Draw', tbNeedsDecision: 'Draw needed',
  saveOrder: 'Save order', clearManual: 'Clear manual order', noBracket: 'No bracket yet',
  slotGroupRank: '{rank} {group}', slotWinner: 'Winner {label}',
  presetItvtg: 'ITVTG format (5 groups)', slotBest: 'Best {rank}', slotBestK: '{rank}, #{k} best',
  drawTitle: 'Draw pairings', drawRandom: 'Random draw', msgDrawDone: 'Pairings updated',
  errBadTemplate: 'Bracket template does not match the groups ({token})',
  vs: 'vs', showMore: 'Show {n} more', showLess: 'Show less', tv: 'TV', diffCol: '+/-', pinLabel: 'PIN: {pin}', retry: 'Retry',
  ev_start: 'start', ev_rally: 'rally', ev_undo: 'undo', ev_special: 'special result', ev_override: 'override', ev_confirm: 'confirm', ev_reopen: 'reopen',
  pinOptional: 'PIN (optional)', hours: 'Hours', label: 'Label', createKey: 'Create key', revoke: 'Revoke',
  tokRevoked: 'Revoked', tokExpired: 'Expired', tokClaimed: 'Claimed', tokNotClaimed: 'Not claimed',
  shownOnce: 'The key is shown only once', refQrSubtitle: 'Scan to score', print: 'Print', printCourtQrs: 'Print court QRs',
  rank_1: '1st', rank_2: '2nd', rank_3: '3rd', rank_4: '4th', rankN: '#{n}',
  notFound: 'Page not found', shortLink: 'Short link', slugInvalid: 'Lowercase letters, digits and dashes only (2–40 chars)', copy: 'Copy', copied: 'Copied',
  urlHints: 'TV: {tv} · Court: {court}', courtUrlExample: 'court-1',
  printIdNote: 'Printed QRs use permanent IDs, so they keep working after court or link renames.',
  date: 'Date', wordmark: 'Pickleball', tournaments: 'Tournaments', tournamentsSub: 'Pick a tournament to follow live scores and schedules', noTournaments: 'No tournaments yet',
  eyebrowCourt: 'Court', eyebrowRef: 'Referee', scoreCallHint: 'serving – receiving – server', rallyWonShort: 'wins rally',
  round_final: 'Final', round_sf: 'Semi-final', round_qf: 'Quarter-final', round_n: 'Round of {n}',
  idleFor: 'Idle {min}m', server: 'Server', upNext: 'Up next', groupN: 'Group {name}', myMatchesCount: '{n} matches',
  setupTournamentDesc: 'Tournament name and date.', setupCourtsDesc: 'Add, rename and reorder courts.',
  setupTeamsDesc: 'Add teams one by one or paste a list from Excel.', setupStagesDesc: 'Group stage and knockout series, with game rules.',
  setupGroupsDesc: 'Split teams into groups, then generate group matches.', setupAdvDesc: 'Generate brackets and close the group stage.',
  sectionCount: '{n} match(es)', sec_now: 'Now playing', sec_upcoming: 'Upcoming', sec_done: 'Finished', sec_noCourt: 'No court yet',
  by_order: 'Order', by_court: 'By court', by_team: 'By team', by_group: 'By group',
  f_court: 'Court', f_team: 'Team', f_group: 'Group / stage', all: 'All', clearFilters: 'Clear filters',
  groupsMatches: 'Groups & matches', activeKeys: '{n} active keys', navMenu: 'Menu',
  champion: 'CHAMPION', tvView_champions: 'Champions',
  copyLink: 'Copy link', share: 'Share',
  linkWarning: 'Anyone with this link (and PIN) can score this court — send it only to the referee.',
  errWrongPin: 'Wrong PIN', errReasonRequired: 'A reason is required',
  errOtherDevice: 'This key is in use on another device — ask the organizer for a new one',
  errNotClaimed: 'Key not claimed yet — scan the QR again', errNotYourCourt: 'This match is not on your court',
  errOrgOnly: 'Organizers only', errReopenFirst: 'Match is confirmed — reopen it first',
  errDownstreamStarted: 'A later match has already started — cannot reopen', errAlreadyStarted: 'Match already started',
  errNotFinished: 'Only finished matches can be confirmed', errNothingToUndo: 'Nothing to undo',
  errTeamsNotSet: 'Both teams must be set first', errPinFormat: 'PIN must be 4–6 digits',
  tvNoUpNext: 'No matches queued', confirmCloseGroup: 'Close the group stage and fill the brackets? Brackets are rebuilt (play-off draw is redone).',
  confirmAllPrompt: 'Confirm {n} finished matches?', msgConfirmedN: 'Confirmed {n} matches', confirmRevoke: 'Revoke this key? The referee using it can no longer score.',
  ruleFinalHint: 'Semi-finals & final: to {to} (switch sides at {sw})',
  errSlugTaken: 'That short link is already taken', errNotLive: 'Match is not live',
  kind_round_robin: 'Round robin', kind_knockout: 'Knockout',
  msgTeamsImported: 'Imported {n} teams', msgTeamAdded: 'Team added', msgStagesCreated: 'Stages created',
  msgGroupsSplit: 'Split into {n} groups', msgMatchesCreated: 'Created {n} group matches', msgBracketsCreated: 'Brackets created',
  msgGroupClosed: 'Group stage closed, brackets filled', saved: 'Saved', copyFailed: 'Copy failed — select and copy manually', msgKeyCreated: 'Referee key created',
}

export type Lang = 'vi' | 'en'
export type T = (key: Key, vars?: Record<string, string | number>) => string

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'vi', setLang: () => {} })

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('plc_lang') === 'en' ? 'en' : 'vi'))
  const setLang = useCallback((l: Lang) => { localStorage.setItem('plc_lang', l); setLangState(l) }, [])
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>
}

export const isDictValue = (s: string) => Object.values(vi).includes(s as never) || Object.values(en).includes(s)

export const useLang = () => useContext(Ctx).lang

export function useT(): T {
  const { lang } = useContext(Ctx)
  return (key, vars) => {
    const s: string = (lang === 'en' ? en : vi)[key]
    return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : s
  }
}

export function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useContext(Ctx)
  const opt = (l: Lang, text: string) => (
    <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}
      className={`h-7 rounded-full px-2.5 text-xs font-bold ${lang === l ? 'bg-white text-brand-700 shadow-sm' : dark ? 'text-brand-100' : 'text-ink-500'}`}>{text}</button>
  )
  return <div className={`inline-flex rounded-full p-0.5 ${dark ? 'bg-brand-800' : 'bg-ink-100'}`}>{opt('vi', 'VI')}{opt('en', 'EN')}</div>
}
