/**
 * Mongoose data models matching the 20-entity Nature:re Urban database architecture.
 * Ready for MongoDB integration while local JSON persistence uses the exact same document shapes.
 */
import mongoose from 'mongoose';

const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['TOP_MANAGEMENT', 'TEAM', 'SITE_STAFF', 'PARTNER'], required: true },
    title: String,
    assignedSiteIds: [String],
    partnerId: String,
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const SiteSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    code: { type: String, required: true },
    name: { type: String, required: true },
    city: { type: String, enum: ['Mumbai', 'Pune'], required: true },
    stage: { type: String, required: true },
    description: String,
    coordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      configured: { type: Boolean, default: false },
    },
    isSampleData: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const ProjectSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    siteId: { type: String, required: true, index: true },
    financialYear: { type: String, default: 'FY 2026-27' },
    status: { type: String, default: 'Active' },
  },
  { timestamps: true }
);

const TaskSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    projectId: { type: String, required: true, index: true },
    siteId: { type: String, required: true, index: true },
    taskListName: String,
    milestone: String,
    taskName: { type: String, required: true },
    parentTaskName: { type: String, default: '' },
    taskDescription: { type: String, default: '' },
    startDate: { type: String, default: null },
    dueDate: { type: String, default: null },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    status: { type: String, enum: ['Not Started', 'In Progress', 'Completed', 'On Hold'], default: 'Not Started' },
    taskOwner: String,
    reviewer: String,
    workHours: { type: Number, default: null },
    percentComplete: { type: Number, default: null },
    tags: [String],
    predecessor: { type: String, default: '' },
    project: String,
    reviewStatus: {
      type: String,
      enum: ['Not Submitted', 'Pending Review', 'Approved', 'Correction Required'],
      default: 'Not Submitted',
    },
  },
  { timestamps: true }
);

const MonthlyPeriodMap = {
  aprMay: { type: Number, default: 0 },
  jun: { type: Number, default: 0 },
  jul: { type: Number, default: 0 },
  aug: { type: Number, default: 0 },
  sep: { type: Number, default: 0 },
  oct: { type: Number, default: 0 },
  nov: { type: Number, default: 0 },
  dec: { type: Number, default: 0 },
  jan: { type: Number, default: 0 },
  feb: { type: Number, default: 0 },
  mar: { type: Number, default: 0 },
};

const BudgetLineSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    financialYear: { type: String, default: 'FY 26-27' },
    fundingRoute: { type: String, enum: ['Direct', 'Through Partnership'], required: true },
    siteId: { type: String, required: true, index: true },
    projectSiteLabel: String,
    budgetHead: String,
    item: { type: String, required: true },
    company: String,
    status: String,
    annualBudget: { type: Number, required: true, default: 0 },
    plan: MonthlyPeriodMap,
    actual: MonthlyPeriodMap,
    woValuePrevFy: { type: Number, default: null },
  },
  { timestamps: true }
);

const PartnerSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    type: { type: String, default: 'Funding Partner' },
    contactPerson: String,
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const PartnerSiteMappingSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    partnerId: { type: String, required: true, index: true },
    siteId: { type: String, required: true, index: true },
    fundingScope: String,
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const FieldReportSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    clientRecordId: String,
    type: {
      type: String,
      enum: ['WORK_COMPLETION', 'PLANT_LOSS', 'MAINTENANCE', 'SITE_ISSUE'],
      required: true,
    },
    siteId: { type: String, required: true, index: true },
    projectId: String,
    taskId: String,
    title: String,
    description: String,
    category: String,
    severity: String,
    quantity: Number,
    workHours: Number,
    speciesName: String,
    locationWithinSite: String,
    followUpAction: String,
    observedAt: String,
    status: {
      type: String,
      enum: ['Draft', 'Pending Sync', 'Submitted', 'Under Review', 'Approved', 'Rejected', 'Correction Required'],
      default: 'Submitted',
    },
    syncStatus: {
      type: String,
      enum: ['Saved Locally', 'Pending Sync', 'Syncing', 'Synced', 'Failed'],
      default: 'Synced',
    },
    submittedByUserId: String,
    submittedByName: String,
    reviewedByName: String,
    reviewNotes: String,
    photoIds: [String],
  },
  { timestamps: true }
);

const PhotographSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    siteId: { type: String, required: true, index: true },
    reportId: String,
    staffId: String,
    staffName: String,
    capturedAt: { type: String, required: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    locationStatus: { type: String, enum: ['GPS_CAPTURED', 'GPS_UNAVAILABLE'], default: 'GPS_UNAVAILABLE' },
    storageRef: String,
    caption: String,
    approved: { type: Boolean, default: false },
    uploadStatus: { type: String, default: 'Synced' },
  },
  { timestamps: true }
);

const NotificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    targetRoles: [String],
    siteId: String,
    type: String,
    title: String,
    message: String,
    linkPath: String,
    readByUserIds: [String],
    createdAtIso: String,
  },
  { timestamps: true }
);

const ActivityLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: String,
    userName: String,
    userRole: String,
    recordType: String,
    recordId: String,
    action: String,
    previousValue: Schema.Types.Mixed,
    newValue: Schema.Types.Mixed,
    siteId: String,
    projectId: String,
    timestamp: String,
  },
  { timestamps: true }
);

export const Models = {
  User: mongoose.models.User || mongoose.model('User', UserSchema),
  Site: mongoose.models.Site || mongoose.model('Site', SiteSchema),
  Project: mongoose.models.Project || mongoose.model('Project', ProjectSchema),
  Task: mongoose.models.Task || mongoose.model('Task', TaskSchema),
  BudgetLine: mongoose.models.BudgetLine || mongoose.model('BudgetLine', BudgetLineSchema),
  Partner: mongoose.models.Partner || mongoose.model('Partner', PartnerSchema),
  PartnerSiteMapping:
    mongoose.models.PartnerSiteMapping || mongoose.model('PartnerSiteMapping', PartnerSiteMappingSchema),
  FieldReport: mongoose.models.FieldReport || mongoose.model('FieldReport', FieldReportSchema),
  Photograph: mongoose.models.Photograph || mongoose.model('Photograph', PhotographSchema),
  Notification: mongoose.models.Notification || mongoose.model('Notification', NotificationSchema),
  ActivityLog: mongoose.models.ActivityLog || mongoose.model('ActivityLog', ActivityLogSchema),
};
