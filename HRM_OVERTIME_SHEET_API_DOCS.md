# HRM OverTime Requests, Attendance Sheet & Live Updates — API Documentation

> **Base URL**: `https://taskitobcknd.wegostation.com` (or local `http://localhost:<PORT>`)  
> **Standard Headers (All Endpoints)**:
> ```http
> Authorization: Bearer <JWT_TOKEN>
> Content-Type: application/json
> ```
> **Standard Success Envelope**:
> ```json
> {
>   "success": true,
>   "data": { ... }
> }
> ```

---

## 1. User OverTime Requests (`engineer`, `leader_sales`)

### 1.1 Fetch My OverTime Requests
- **API**: `GET /api/user/requests/over-time`
- **Roles Allowed**: `engineer`, `leader_sales`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Query Params**:
  | Param | Type | Required | Default | Description |
  | :--- | :--- | :--- | :--- | :--- |
  | `status` | string | No | `pending` | `pending` (طلبات قيد الانتظار) أو `history` (الموافق عليها والمرفوضة: `approve` & `reject`) أو `approve` / `reject` / `all` |
  | `page` | number | No | `1` | رقم الصفحة |
  | `limit` | number | No | `10` | عدد العناصر في الصفحة |
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "data": [
        {
          "id": "uuid-string",
          "userId": "user-uuid",
          "date": "2026-12-12",
          "status": "pending",
          "createdAt": "2026-12-12T09:00:00.000Z",
          "updatedAt": "2026-12-12T09:00:00.000Z",
          "user": {
            "id": "user-uuid",
            "name": "Ahmed Ali",
            "phone": "01000000000",
            "image": "https://...",
            "role": "engineer"
          }
        }
      ],
      "pagination": {
        "total": 1,
        "page": 1,
        "limit": 10,
        "totalPages": 1
      },
      "counts": {
        "pending": 1,
        "history": 3
      }
    }
  }
  ```
- **الشرح**: يجلب طلبات الـ Overtime الخاصة بالمستخدم المسجل فقط (`req.user.id`) مع تقسيمها إلى `pending` و`history` وإرجاع إجمالي عدد كل قسم في `counts`.

---

### 1.2 Submit OverTime Request
- **API**: `POST /api/user/requests/over-time`
- **Roles Allowed**: `engineer`, `leader_sales`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`, `Content-Type: application/json`
- **Body**:
  ```json
  {
    "date": "2026-12-12"
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Overtime request submitted successfully"
    }
  }
  ```
- **الشرح**: يُنشئ طلب Overtime جديد للمستخدم المسجل بحالة افتراضية `pending` (يقبل حقل `date` فقط)، ويرسل إشعاراً لجميع الأدمن.

---

### 1.3 Edit My Pending OverTime Request (Date Only)
- **API**: `PUT /api/user/requests/over-time/:id`
- **Roles Allowed**: `engineer`, `leader_sales`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`, `Content-Type: application/json`
- **Path Params**: `id` (UUID الخاص بالطلب)
- **Body**:
  ```json
  {
    "date": "2026-12-15"
  }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Overtime request updated successfully"
    }
  }
  ```
- **Errors**:
  - `400`: `"Only pending requests can be edited"` (إذا لم تكن الحالة `pending`)
  - `403`: `"You can only edit your own requests"`
  - `404`: `"Overtime request not found"`
- **الشرح**: يسمح للمستخدم بتعديل `date` فقط، وبشرط أن يكون الطلب ملكه وحالته `pending`.

---

### 1.4 Delete My Pending OverTime Request
- **API**: `DELETE /api/user/requests/over-time/:id`
- **Roles Allowed**: `engineer`, `leader_sales`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Path Params**: `id` (UUID الخاص بالطلب)
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Overtime request deleted successfully"
    }
  }
  ```
- **Errors**:
  - `400`: `"Only pending requests can be deleted"`
  - `403`: `"You can only delete your own requests"`
  - `404`: `"Overtime request not found"`
- **الشرح**: يحذف الطلب بشرط أن يكون ملك المستخدم وحالته `pending` فقط.

---

## 2. Admin OverTime Requests (`admin`, `super_admin`)

### 2.1 Fetch All OverTime Requests (Filterable by `userId`)
- **API**: `GET /api/admin/hrm/over-time-requests`
- **Roles Allowed**: `admin`, `super_admin`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Query Params**:
  | Param | Type | Required | Default | Description |
  | :--- | :--- | :--- | :--- | :--- |
  | `status` | string | No | `pending` | `pending` أو `history` (`approve` & `reject`) أو `approve` / `reject` / `all` |
  | `userId` | string (UUID) | No | - | فلترة الطلبات لموظف محدد |
  | `page` | number | No | `1` | رقم الصفحة |
  | `limit` | number | No | `10` | عدد العناصر في الصفحة |
- **Response (`200 OK`)**: نفس هيكل الاستجابة في `1.1` (`data`, `pagination`, `counts`).
- **الشرح**: يجلب جميع طلبات الموظفين للأدمن مع إمكانية الفلترة بـ `userId` وحالة الطلب (`pending` / `history`).

---

### 2.2 Add OverTime Request (Admin)
- **API**: `POST /api/admin/hrm/over-time-requests`
- **Roles Allowed**: `admin`, `super_admin`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`, `Content-Type: application/json`
- **Body**:
  ```json
  {
    "userId": "user-uuid",
    "date": "2026-12-12",
    "status": "pending"
  }
  ```
  > `status` اختياري (`"pending"` | `"approve"` | `"reject"`، والافتراضي `"pending"`).
- **Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Overtime request created successfully"
    }
  }
  ```
- **الشرح**: يتيح للأدمن إضافة طلب لأي موظف مع تحديد جميع الأعمدة (`userId`, `date`, `status`).

---

### 2.3 Edit OverTime Request (All Columns - Admin)
- **API**: `PUT /api/admin/hrm/over-time-requests/:id`
- **Roles Allowed**: `admin`, `super_admin`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`, `Content-Type: application/json`
- **Path Params**: `id` (UUID الخاص بالطلب)
- **Body** (جميع الحقول اختيارية، حقل واحد على الأقل):
  ```json
  {
    "userId": "user-uuid",
    "date": "2026-12-15",
    "status": "approve"
  }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Overtime request updated successfully"
    }
  }
  ```
- **الشرح**: يتيح للأدمن تعديل جميع الأعمدة (`userId`, `date`, `status`) في أي حالة، ويرسل إشعاراً للموظف عند تغيير الحالة إلى `approve` أو `reject`.

---

### 2.4 Change OverTime Request Status (Admin)
- **API**: `PUT /api/admin/hrm/over-time-requests/:id/status`
- **Roles Allowed**: `admin`, `super_admin`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`, `Content-Type: application/json`
- **Path Params**: `id` (UUID الخاص بالطلب)
- **Body**:
  ```json
  {
    "status": "approve"
  }
  ```
  > القيم المسموحة: `"pending"` | `"approve"` | `"reject"`
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Status updated successfully"
    }
  }
  ```
- **الشرح**: تغيير حالة الطلب وإرسال إشعار فوري للموظف عند القبول أو الرفض.

---

### 2.5 Delete Pending OverTime Request (Admin)
- **API**: `DELETE /api/admin/hrm/over-time-requests/:id`
- **Roles Allowed**: `admin`, `super_admin`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Path Params**: `id` (UUID الخاص بالطلب)
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Overtime request deleted successfully"
    }
  }
  ```
- **Errors**:
  - `400`: `"Only pending requests can be deleted"`
  - `404`: `"Overtime request not found"`
- **الشرح**: يحذف الطلب بشرط أن تكون حالته `pending` فقط (حتى للأدمن لا يمكن حذف الطلبات المعتمدة أو المرفوضة).

---

## 3. Attendance Summary Sheet (`admin`, `super_admin`)

### 3.1 Get Attendance Sheet (Multi-Month)
- **API**: `GET /api/admin/hrm/attendance-sheet`
- **Roles Allowed**: `admin`, `super_admin`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Query Params**:
  | Param | Type | Required | Default | Description |
  | :--- | :--- | :--- | :--- | :--- |
  | `year` | number | No | Current Year | السنة المطلوبة (مثال: `2026`) |
  | `months` | string | No | Current Month | شهر واحد أو عدة شهور مفصولة بفاصلة (مثال: `12` أو `10,11,12`) |
  | `search` | string | No | `""` | بحث بالاسم أو القسم أو الهاتف |
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "year": 2026,
      "months": [11, 12],
      "totalUsers": 1,
      "data": [
        {
          "user": {
            "id": "user-uuid",
            "name": "Ahmed Ali",
            "phone": "01000000000",
            "image": "https://...",
            "role": "engineer",
            "department": "Engineering"
          },
          "attendanceDays": 20,
          "onsiteDays": 15,
          "onlineDays": 5,
          "onlineCheckinOnlyDays": 1,
          "onlineCheckoutOnlyDays": 1,
          "onlineAllDays": 3,
          "onlineHours": 40.5,
          "onlineHoursFormatted": "40:30",
          "holidayDays": 4,
          "holidayWithApproveDays": 2,
          "holidayWithoutRequestDays": 1,
          "holidayWithRejectDays": 1,
          "delayHours": 1.5,
          "delayFormatted": "01:30",
          "overtimeHours": 2,
          "overtimeFormatted": "02:00"
        }
      ]
    }
  }
  ```
- **الشرح**: يحسب ملخص الحضور لكل موظف فعال عبر الشهور المختارة باستخدام نفس محرك `calculateAttendanceReport` بدقة 100%، ويرجع عدد أيام الحضور، أيام الأونلاين وتفصيلها (`checkin only`, `checkout only`, `all`)، وساعات الـ Overtime المعتمدة (`over_time_requests.status = 'approve'`) وساعات التأخير بصيغة `HH:MM` (مثل `09:00`).

---

## 4. Updated Existing Endpoints

### 4.1 Attendance Report Overtime Rule
- **API**: `GET /api/admin/user/:id/attendance-report?from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&limit=15`
- **شرح التعديل**:
  - تم توحيد حساب الـ Overtime في دالة واحدة (`calculateOvertimeHours` في `src/utils/attendanceDelay.ts`).
  - لا يتم احتساب أي `over_time` لأي يوم أو إضافته إلى `summary.totalOvertimeHours` إلا إذا كان للمستخدم طلب في جدول `over_time_requests` بحالة `approve` في نفس ذلك التاريخ.

### 4.2 Employee Live (Exclude Absent Users Today)
- **API**: `GET /api/admin/user/employee-live?page=1&limit=10&search=`
- **شرح التعديل**:
  - تم تعديل `getEmployeeLive` ليقتصر فقط على الموظفين الذين سجلوا حضوراً فعلياً اليوم (لديهم سجل في `attendance` بتاريخ اليوم)، واستبعاد الموظفين الغائبين الذين لم يحضروا نهائياً اليوم مع الحفاظ على دقة الـ Pagination.

---

## 5. ملخص التعديلات المنفذة (Summary of Changes)
1. **Model & Schema**: إضافة `over_time_requests` (`id`, `user_id`, `date`, `status`, `created_at`, `updated_at`).
2. **Unified Overtime Calculation**: إنشاء `calculateOvertimeHours` و`getApprovedOverTimeDatesSet` وربط `calculateAttendanceReport` بها.
3. **OverTime Requests APIs + UI**: بناء Service وControllers وRoutes للمستخدمين (`engineer`, `leader_sales`) وللأدمن (`admin`, `super_admin`) مع صفحة `OverTimeRequests.jsx` و`OverTimeRequestModal.jsx` وربطها في Sidebar و`MyHRM.jsx`.
4. **Attendance Sheet**: بناء `attendanceSheetService.ts` و`GET /api/admin/hrm/attendance-sheet` وصفحة `AttendanceSheet.jsx` بدوائر الشهور المتعددة والبحث وتفصيل الأونلاين وصيغة `HH:MM`.
5. **Employee Live**: تحديث `getEmployeeLive` لاستبعاد الغائبين غير الحاضرين اليوم.
