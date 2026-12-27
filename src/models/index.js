const { sequelize } = require('../config/database');
const User = require('./User');
const Company = require('./Company');
const Skill = require('./Skill');
const StudentSkill = require('./StudentSkill');
const RefreshToken = require('./RefreshToken');
const Vacancy = require('./Vacancy');
const VacancySkill = require('./VacancySkill');
const Document = require('./Document');
const Application = require('./Application');
const Interview = require('./Interview');
const ApplicationReview = require('./ApplicationReview');
const ApplicationStatusHistory = require('./ApplicationStatusHistory');
const ChatMessage = require('./ChatMessage');

// ============================================================
// 1. One-to-One (1:1) Associations
// ============================================================

// 1 Recruiter <-> 1 Company (BR-01)
User.hasOne(Company, { foreignKey: 'recruiter_id', as: 'company' });
Company.belongsTo(User, { foreignKey: 'recruiter_id', as: 'recruiter' });

// 1 Application <-> 1 Interview
Application.hasOne(Interview, { foreignKey: 'application_id', as: 'interview' });
Interview.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });

// 1 Application <-> 1 ApplicationReview
Application.hasOne(ApplicationReview, { foreignKey: 'application_id', as: 'review' });
ApplicationReview.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });

// ============================================================
// 2. One-to-Many (1:N) Associations
// ============================================================

// User (Auth) -> RefreshTokens
User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User (Student) -> Documents
User.hasMany(Document, { foreignKey: 'user_id', as: 'documents' });
Document.belongsTo(User, { foreignKey: 'user_id', as: 'owner' });

// User (Student) -> Applications
User.hasMany(Application, { foreignKey: 'student_id', as: 'applications' });
Application.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

// User (Recruiter) -> ApplicationReviews
User.hasMany(ApplicationReview, { foreignKey: 'recruiter_id', as: 'reviewsGiven' });
ApplicationReview.belongsTo(User, { foreignKey: 'recruiter_id', as: 'recruiter' });

// User (Actor) -> ApplicationStatusHistories
User.hasMany(ApplicationStatusHistory, { foreignKey: 'changed_by', as: 'statusChanges' });
ApplicationStatusHistory.belongsTo(User, { foreignKey: 'changed_by', as: 'actor' });

// User -> ChatMessages (ApplyBot history)
User.hasMany(ChatMessage, { foreignKey: 'user_id', as: 'chatMessages' });
ChatMessage.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Company -> Vacancies
Company.hasMany(Vacancy, { foreignKey: 'company_id', as: 'vacancies' });
Vacancy.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

// Vacancy -> Applications
Vacancy.hasMany(Application, { foreignKey: 'vacancy_id', as: 'applications' });
Application.belongsTo(Vacancy, { foreignKey: 'vacancy_id', as: 'vacancy' });

// Document -> Applications (CV & Portfolio snapshots)
Document.hasMany(Application, { foreignKey: 'cv_document_id', as: 'cvApplications' });
Application.belongsTo(Document, { foreignKey: 'cv_document_id', as: 'cvDocument' });

Document.hasMany(Application, { foreignKey: 'portfolio_document_id', as: 'portfolioApplications' });
Application.belongsTo(Document, { foreignKey: 'portfolio_document_id', as: 'portfolioDocument' });

// Application -> ApplicationStatusHistories (Audit trail)
Application.hasMany(ApplicationStatusHistory, { foreignKey: 'application_id', as: 'statusHistories' });
ApplicationStatusHistory.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });

// ============================================================
// 3. Many-to-Many (M:N) Associations
// ============================================================

// Student <-> Skill via student_skills (with proficiency_level)
User.belongsToMany(Skill, {
  through: StudentSkill,
  foreignKey: 'student_id',
  otherKey: 'skill_id',
  as: 'skills',
});
Skill.belongsToMany(User, {
  through: StudentSkill,
  foreignKey: 'skill_id',
  otherKey: 'student_id',
  as: 'students',
});

// Vacancy <-> Skill via vacancy_skills
Vacancy.belongsToMany(Skill, {
  through: VacancySkill,
  foreignKey: 'vacancy_id',
  otherKey: 'skill_id',
  as: 'skills',
});
Skill.belongsToMany(Vacancy, {
  through: VacancySkill,
  foreignKey: 'skill_id',
  otherKey: 'vacancy_id',
  as: 'vacancies',
});

module.exports = {
  sequelize,
  User,
  Company,
  Skill,
  StudentSkill,
  RefreshToken,
  Vacancy,
  VacancySkill,
  Document,
  Application,
  Interview,
  ApplicationReview,
  ApplicationStatusHistory,
  ChatMessage,
};
