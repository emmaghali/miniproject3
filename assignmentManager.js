// Observer
class Observer {
 
  notify(studentName, assignmentName, status) {
    let message;

    const s = status.toLowerCase();

    if (s === "released") {
      message = `${studentName}, ${assignmentName} has been released.`;
    } else if (s === "working") {
      message = `${studentName} is working on ${assignmentName}.`;
    } else if (s === "submitted") {
      message = `${studentName} has submitted ${assignmentName}.`;
    } else if (s.includes("pass")) {
      message = `${studentName} has passed ${assignmentName}`;
    } else if (s.includes("fail")) {
      message = `${studentName} has failed ${assignmentName}`;
    } else if (s === "final reminder") {
      message = `${studentName}, final reminder for ${assignmentName}!`;
    } else {
      message = `${studentName}, ${assignmentName} is now ${status}.`;
    }

    console.log(`Observer \u2192 ${message}`);
  }
}

// Assignment Class
class Assignment {
  #grade;

  constructor(assignmentName) {
    this.assignmentName = assignmentName;
    this.status = "not assigned";
    this.#grade = null;
  }

  // sets grade
  setGrade(grade) {
    this.#grade = grade;

    // for pass/ fail
    if (typeof grade === "number") {
      if (grade > 50) {
        this.status = "passed"; // contains "pass"
      } else {
        this.status = "failed"; // contains "fail"
      }
    }
  }
}

// Student Class
class Student {
  
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.assignmentStatuses = []; 
    this.overallGrade = null;

    this._observer = observer;
    this._grades = []; // store grades for averaging
    this._workTimers = {}; // assignmentName -> timeout id
  }

  // setters
  setFullName(name) {
    this.fullName = name;
  }

  setEmail(email) {
    this.email = email;
  }

  // finds assignment
  _findAssignment(assignmentName) {
    return this.assignmentStatuses.find(
      (a) => a.assignmentName === assignmentName
    );
  }

  _ensureAssignment(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      assignment.status = "released";
      this.assignmentStatuses.push(assignment);
    }
    return assignment;
  }

  // notify methods
  _notify(assignmentName, status) {
    if (this._observer) {
      this._observer.notify(this.fullName, assignmentName, status);
    }
  }

 // updates grade
  _updateOverallGrade() {
    if (this._grades.length === 0) {
      this.overallGrade = null;
      return;
    }
    const sum = this._grades.reduce((acc, g) => acc + g, 0);
    this.overallGrade = sum / this._grades.length;
  }

 // updates status
  updateAssignmentStatus(assignmentName, grade) {
    let assignment = this._findAssignment(assignmentName);

    if (!assignment) {
      // create and mark as released
      assignment = new Assignment(assignmentName);
      assignment.status = "released";
      this.assignmentStatuses.push(assignment);
      this._notify(assignmentName, "released");
    }

    if (typeof grade === "number") {
      assignment.setGrade(grade);
      this._grades.push(grade);
      this._updateOverallGrade();
      this._notify(assignmentName, assignment.status);
    }
  }

  // gets status
  getAssignmentStatus(assignmentName) {
  const assignment = this._findAssignment(assignmentName);
  if (!assignment) {
    return "Hasn't been assigned";
  }

  const s = assignment.status.toLowerCase();

  if (s.includes("pass")) {
    assignment.status = "Pass";
    return "Pass";
  }

  if (s.includes("fail")) {
    assignment.status = "Fail";
    return "Fail";
  }

  return assignment.status;
}

  // returns overall grade
  getGrade() {
    return this.overallGrade;
  }

  // sets status to working
  startWorking(assignmentName) {
    const assignment = this._ensureAssignment(assignmentName);
    assignment.status = "working";
    this._notify(assignmentName, "working");

    // clear any existing timer for this assignment
    if (this._workTimers[assignmentName]) {
      clearTimeout(this._workTimers[assignmentName]);
    }

    this._workTimers[assignmentName] = setTimeout(() => {
      this.submitAssignment(assignmentName);
    }, 500);
  }

 // change status to submitted
  submitAssignment(assignmentName) {
    const assignment = this._ensureAssignment(assignmentName);

    // if already submitted/graded, avoid double submission.
    const current = assignment.status.toLowerCase();
    if (
      current.includes("submitted") ||
      current.includes("pass") ||
      current.includes("fail")
    ) {
      return;
    }

    // cancel any pending "startWorking" timer
    if (this._workTimers[assignmentName]) {
      clearTimeout(this._workTimers[assignmentName]);
      delete this._workTimers[assignmentName];
    }

    assignment.status = "submitted";
    this._notify(assignmentName, "submitted");

    // simulate async grading
    setTimeout(() => {
      const grade = Math.floor(Math.random() * 101); // 0–100
      assignment.setGrade(grade);
      this._grades.push(grade);
      this._updateOverallGrade();

      // notify with pass/fail status
      this._notify(assignmentName, assignment.status);
    }, 500);
  }

  
  handleFinalReminder(assignmentName) {
    const assignment = this._ensureAssignment(assignmentName);

    const s = assignment.status.toLowerCase();
    // if already graded (pass/fail), nothing to do
    if (s.includes("pass") || s.includes("fail")) {
      return;
    }

    assignment.status = "final reminder";
    this._notify(assignmentName, "final reminder");

    // submit immediately, even if still working or not started
    this.submitAssignment(assignmentName);
  }
}

// Classlist Class
class ClassList {
  constructor(observer) {
    this.students = [];
    this.observer = observer;
  }

 // adds a student
  addStudent(student) {
    this.students.push(student);
    console.log(`${student.fullName} has been added to the classlist.`);
  }

  // removes student
  removeStudent(studentOrName) {
    const name =
      typeof studentOrName === "string"
        ? studentOrName
        : studentOrName.fullName;

    this.students = this.students.filter((s) => s.fullName !== name);
  }

  // find sstudent 
  findStudentByName(fullName) {
    return this.students.find((s) => s.fullName === fullName);
  }

  // finds non sumbmitted assignment
  findOutstandingAssignments(assignmentName) {
    const result = [];

    if (assignmentName) {
      this.students.forEach((student) => {
        const assignment = student.assignmentStatuses.find(
          (a) => a.assignmentName === assignmentName
        );

        if (!assignment) {
          // hasn't even created the assignment object yet -> outstanding
          result.push(student.fullName);
          return;
        }

        const s = assignment.status.toLowerCase();
        const completed = s.includes("pass") || s.includes("fail");
        const submitted = s.includes("submitted");

        if (!completed && !submitted) {
          result.push(student.fullName);
        }
      });
    } else {
      // any assignment that is released but not submitted
      this.students.forEach((student) => {
  const hasOutstanding = student.assignmentStatuses.some((a) => {
    const s = a.status.toLowerCase();
    const released = s.includes("released");
    const submitted = s.includes("submitted");
    const completed = s.includes("pass") || s.includes("fail");
    return released && !submitted && !completed;
    });

  if (hasOutstanding) {
    result.push(student.fullName);
  }
    });
    }

    return result;
  }

  releaseAssignmentsParallel(assignmentNames) {
    const promises = assignmentNames.map(
      (assignmentName) =>
        new Promise((resolve) => {
          // small async delay to simulate asynchronous release
          setTimeout(() => {
            this.students.forEach((student) => {
              student.updateAssignmentStatus(assignmentName);
            });
            resolve();
          }, 0);
        })
    );

    return Promise.all(promises).then(() => {});
  }

  sendReminder(assignmentName) {
    this.students.forEach((student) => {
      const assignment = student.assignmentStatuses.find(
        (a) => a.assignmentName === assignmentName
      );

      if (!assignment) {
        // create first so reminder is meaningful
        student.updateAssignmentStatus(assignmentName);
      }

      // delegate to student to handle final reminder + submit
      student.handleFinalReminder(assignmentName);
    });
  }
}