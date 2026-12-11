export const adminMessages = {
  vi: {
    nav: 'Quản lý', overview: 'Tổng quan',
    heading: { title: 'Quản lý', accent: 'hệ thống', intro: 'Theo dõi hoạt động tuyển dụng và xử lý các tin, tài khoản cần xem xét.' },
    applications: 'Hồ sơ ứng tuyển', postings: 'Tin tuyển dụng', accounts: 'Tài khoản theo vai trò', total: 'Tổng số',
    moderation: 'Kiểm duyệt', reportedAccounts: 'Tài khoản bị báo cáo', activity: 'Hoạt động đăng nhập', lastWeek: '7 ngày qua',
    searchAccounts: 'Tìm theo tên hoặc tên đăng nhập', allRoles: 'Tất cả vai trò', emptyAccounts: 'Không tìm thấy tài khoản phù hợp.',
    promotion: {
      action: 'Cấp quyền admin', title: 'Cấp quyền quản trị?', cancel: 'Hủy',
      description: 'Vai trò của tài khoản sẽ chuyển từ {role} sang Quản trị viên.',
      success: 'Đã cấp quyền quản trị cho {username}.',
    },
    visibility: {
      heading: { title: 'Quản lý', accent: 'tin tuyển dụng', intro: 'Ẩn tin cần điều chỉnh và gửi lý do cho nhà tuyển dụng.' },
      visible: 'Đang hiển thị', search: 'Tìm theo tên tin hoặc công ty', reason: 'Lý do ẩn', hide: 'Ẩn tin', restore: 'Hiện lại',
      notice: 'Lý do sẽ được gửi vào Tin nhắn hệ thống của nhà tuyển dụng.', hideAndSend: 'Ẩn và gửi lý do', cancel: 'Hủy',
    },
  },
  en: {
    nav: 'Management', overview: 'Overview',
    heading: { title: 'Manage', accent: 'JobLink', intro: 'Track hiring activity and review postings and accounts that need attention.' },
    applications: 'Applications', postings: 'Job postings', accounts: 'Accounts by role', total: 'Total',
    moderation: 'Moderation', reportedAccounts: 'Reported accounts', activity: 'Sign-in activity', lastWeek: 'Last 7 days',
    searchAccounts: 'Search by name or username', allRoles: 'All roles', emptyAccounts: 'No matching accounts found.',
    promotion: {
      action: 'Grant admin access', title: 'Grant administrator access?', cancel: 'Cancel',
      description: 'This account’s role will change from {role} to Administrator.',
      success: 'Granted administrator access to {username}.',
    },
    visibility: {
      heading: { title: 'Manage', accent: 'job postings', intro: 'Hide postings that need changes and let the recruiter know why.' },
      visible: 'Visible', search: 'Search by posting or company', reason: 'Reason for hiding', hide: 'Hide posting', restore: 'Show again',
      notice: 'The recruiter will receive the reason in a system message.', hideAndSend: 'Hide and notify', cancel: 'Cancel',
    },
  },
  ja: {
    nav: '管理', overview: '概要',
    heading: { title: 'システム', accent: '管理', intro: '採用状況を確認し、審査が必要な求人やアカウントに対応できます。' },
    applications: '応募数', postings: '求人', accounts: '役割別アカウント', total: '合計',
    moderation: '審査・対応', reportedAccounts: '報告されたアカウント', activity: 'ログイン状況', lastWeek: '過去7日間',
    searchAccounts: '氏名またはユーザー名で検索', allRoles: 'すべての役割', emptyAccounts: '一致するアカウントが見つかりません。',
    promotion: {
      action: '管理者権限を付与', title: '管理者権限を付与しますか？', cancel: 'キャンセル',
      description: 'このアカウントの役割を「{role}」から「管理者」に変更します。',
      success: '{username} に管理者権限を付与しました。',
    },
    visibility: {
      heading: { title: '掲載求人の', accent: '管理', intro: '修正が必要な求人を非表示にし、理由を採用担当者に伝えます。' },
      visible: '掲載中', search: '求人名または会社名で検索', reason: '非表示の理由', hide: '求人を非表示にする', restore: '再表示',
      notice: '理由はシステムメッセージで採用担当者に届きます。', hideAndSend: '非表示にして通知', cancel: 'キャンセル',
    },
  },
  ko: {
    nav: '관리', overview: '개요',
    heading: { title: '시스템', accent: '관리', intro: '채용 활동을 확인하고 검토가 필요한 공고와 계정을 관리하세요.' },
    applications: '지원서', postings: '채용 공고', accounts: '역할별 계정', total: '전체',
    moderation: '검토·관리', reportedAccounts: '신고된 계정', activity: '로그인 활동', lastWeek: '최근 7일',
    searchAccounts: '이름 또는 사용자 이름으로 검색', allRoles: '모든 역할', emptyAccounts: '일치하는 계정이 없습니다.',
    promotion: {
      action: '관리자 권한 부여', title: '관리자 권한을 부여할까요?', cancel: '취소',
      description: '이 계정의 역할이 {role}에서 관리자로 변경됩니다.',
      success: '{username} 계정에 관리자 권한을 부여했습니다.',
    },
    visibility: {
      heading: { title: '채용 공고', accent: '관리', intro: '수정이 필요한 공고를 숨기고 채용 담당자에게 사유를 알립니다.' },
      visible: '공개 중', search: '공고 제목 또는 회사명으로 검색', reason: '숨김 사유', hide: '공고 숨기기', restore: '다시 공개',
      notice: '숨김 사유가 채용 담당자에게 시스템 메시지로 전송됩니다.', hideAndSend: '숨기고 알리기', cancel: '취소',
    },
  },
};
