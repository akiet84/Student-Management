-- V2: Demo seed accounts for all four roles (password for all demo accounts: Demo@1234)

INSERT INTO users (username, email, password_hash, full_name, role, active)
VALUES
    ('admin', 'admin@training.local', '$2a$10$2mrFhW.opRPnu0XyCMOlYOSu1VeU93.rUGDpQv5rgSxlG/jeIIKm.', 'Nguyễn Quản Trị', 'TRAINING_ADMIN', TRUE),
    ('instructor', 'instructor@training.local', '$2a$10$2mrFhW.opRPnu0XyCMOlYOSu1VeU93.rUGDpQv5rgSxlG/jeIIKm.', 'Trần Giảng Viên', 'INSTRUCTOR', TRUE),
    ('student', 'student@training.local', '$2a$10$2mrFhW.opRPnu0XyCMOlYOSu1VeU93.rUGDpQv5rgSxlG/jeIIKm.', 'Lê Học Viên', 'STUDENT', TRUE),
    ('manager', 'manager@training.local', '$2a$10$2mrFhW.opRPnu0XyCMOlYOSu1VeU93.rUGDpQv5rgSxlG/jeIIKm.', 'Phạm Quản Lý', 'TRAINING_MANAGER', TRUE);

INSERT INTO instructors (user_id, employee_code, phone, specialization, bio, active)
SELECT id, 'GV-001', '0901000001', 'Kỹ thuật phần mềm & Java', 'Giảng viên demo mặc định', TRUE
FROM users
WHERE username = 'instructor';

INSERT INTO students (user_id, student_code, phone, department, status)
SELECT id, 'HV-001', '0902000001', 'Phòng Kỹ thuật', 'ACTIVE'
FROM users
WHERE username = 'student';
