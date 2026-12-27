# Horizon API

Back end of a management system for a training centre: students, teachers, courses, classes, schedules, grades, attendance, diplomas, payments and invoices. Express and MongoDB. The web app is in [HorizonFrontEnd](https://github.com/mohsen-bernaoui/HorizonFrontEnd).

## Run it

```bash
cp .env.example .env   # set MONGO_URI and JWT_SECRET
npm ci
node app.js            # http://localhost:3000
```

The first administrator has to be inserted into the `users` collection by hand (bcrypt password, `role: "admin"`).

## Access

Every route except sign-in needs an active staff account. Only an administrator manages accounts and reads the activity log. `npm test` checks this against a real MongoDB.

## Data model

An arrow means one [Mongoose schema](src/models) refers to another.

```mermaid
flowchart LR
    Absence --> Student
    Absence --> Class
    Availability --> Teacher
    Class --> Student
    Class --> Formation
    Course --> Teacher
    Diploma --> Student
    Diploma --> Class
    Diploma --> Formation
    Formation --> Course
    Grade --> Student
    Grade --> Course
    Grade --> Class
    Invoice --> Student
    Invoice --> Formation
    Log --> User
    Payment --> Student
    Payment --> Invoice
    ReportCard --> Student
    ReportCard --> Course
    Teacher --> Formation
    Teacher --> Course
    Schedule --> Class
    Schedule --> Salle
    Schedule --> Course
    Schedule --> Teacher
    Student --> Formation
    Student --> Class
    Student --> Invoice
    Student --> Payment
    Student --> Absence
    Student --> Grade
    Student --> ReportCard
    Student --> Diploma
```

## Known limits

Input validation is thin on several routes, and errors are returned in French and English.
