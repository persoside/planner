CREATE DATABASE IF NOT EXISTS plannerDb;
USE plannerDb;

CREATE TABLE users (
  id           CHAR(36)      PRIMARY KEY,
  name         VARCHAR(120)  NOT NULL,
  email        VARCHAR(160)  NOT NULL UNIQUE,
  password_hash CHAR(60)     NOT NULL,
  created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  total_tasks INT            NOT NULL DEFAULT 0,
  completed_tasks INT        NOT NULL DEFAULT 0,
  performance_rate INT       NOT NULL DEFAULT 0
);

CREATE TABLE projects (
  id           CHAR(36)     PRIMARY KEY,
  user_id      CHAR(36)     NOT NULL,
  name         VARCHAR(160) NOT NULL,
  color        CHAR(7)      NOT NULL,
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE tasks (
  id             CHAR(36)     PRIMARY KEY,
  project_id     CHAR(36)     NOT NULL,
  title          VARCHAR(200) NOT NULL,
  status         VARCHAR(40)  NOT NULL DEFAULT 'todo',
  priority       ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  assignee       VARCHAR(120),
  due_date       DATETIME,
  custom_json    JSON,
  pomodoro_count INT          NOT NULL DEFAULT 0,
  created_at     TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);