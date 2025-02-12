const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const SalarySchema = new Schema({
  teacherId: { type: Schema.Types.ObjectId, ref: "Teacher", required: true },
  amount: { type: Number },
  method: {
    type: String,
    enum: ["Virement Bancaire", "Chèque", "Espèces", "Autre"],
    required: true,
  },
  paymentDate: { type: Date },
  month: { type: Date, required: true },
  paid: { type: Boolean, default: false },
  details: {
    bonuses: [
      {
        reason: { type: String },
        amount: { type: Number },
      },
    ],
    deductions: [
      {
        reason: { type: String},
        amount: { type: Number },
      },
    ],
  },
  dateCreated: { type: Date, default: Date.now },
});

SalarySchema.pre("validate", async function (next) {
  if (this.isNew) {
    const teacher = await mongoose.model("Teacher").findById(this.teacherId);
    if (teacher) {
      const baseAmount =
        teacher.salaryInfo.hourlyRate * teacher.salaryInfo.workHours;

      const totalBonuses = this.details.bonuses
        ? this.details.bonuses.reduce((sum, bonus) => sum + bonus.amount, 0)
        : 0;

      const totalDeductions = this.details.deductions
        ? this.details.deductions.reduce((sum, deduction) => sum + deduction.amount, 0)
        : 0;

      this.amount = baseAmount + totalBonuses - totalDeductions;
    }
  }
  next();
});

module.exports = mongoose.model("Salary", SalarySchema);
