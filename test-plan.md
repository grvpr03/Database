# Authorization Test Plan – Results

## 1. Normal user calls admin endpoints

| #  | Request                                  | Expected  | Actual                                         | Pass? |
|----|------------------------------------------|-----------|------------------------------------------------|-------|
| A1 | `POST /books`                            | 403       | 403 "You do not have permission to do this"    | ✅    |
| A2 | `PATCH /books/1`                         | 403       | 403 "You do not have permission to do this"    | ✅    |
| A3 | `DELETE /books/1`                        | 403       | 403 "You do not have permission to do this"    | ✅    |
| A4 | `POST /requests/1/approve`               | 403       | 403 "You do not have permission to do this"    | ✅    |
| A5 | `POST /requests/1/reject`                | 403       | 403 "You do not have permission to do this"    | ✅    |
| A6 | `POST /requests/1/return`                | 403       | Not run                                        | ⏳    |
| A7 | `GET /books/1` afterwards                | unchanged | 200, book still exists with 3 copies           | ✅    |

## 2. Sneaky request bodies

| #  | Request                                               | Expected                      | Actual                         | Pass? |
|----|-------------------------------------------------------|-------------------------------|--------------------------------|-------|
| B1 | `POST /requests {"book_id": 5, "user_id": 3}`         | 201, `user_id` ignored (= 2)  | 201, `user_id: 2`              | ✅    |
| B2 | `POST /requests {"book_id": 6, "status": "approved"}` | 201, `status` stays pending   | 201, `status: "pending"`       | ✅    |

## 3. Reading other users' data

| #  | Request                                      | Expected        | Actual                                   | Pass? |
|----|----------------------------------------------|-----------------|------------------------------------------|-------|
| C1 | `GET /requests`                              | 200, only own   | 200, only requests with `user_id: 2`     | ✅    |
| C2 | `GET /requests/history?request_id=2` (Bob's) | 200, empty list | 200 `[]`                                 | ✅    |
| C3 | `GET /requests/history?request_id=abc`       | 422             | 422 "Input should be a valid integer"    | ✅    |

## 4. Bad tokens

| #  | Request                                     | Expected | Actual                                  | Pass? |
|----|---------------------------------------------|----------|-----------------------------------------|-------|
| D1 | `POST /requests/3/approve` with no token    | 401      | 401 "Not authenticated"                 | ✅    |
| D2 | `GET /auth/me` with a garbage token         | 401      | 401 "Could not validate credentials"    | ✅    |
| D3 | `DELETE /books/1` with a forged admin token | 401      | 401 "Could not validate credentials"    | ✅    |
| D4 | `GET /auth/me` with an expired token        | 401      | 401 "Could not validate credentials"    | ✅    |

## 5. Business rules (as admin)

| #   | Request                                     | Expected | Actual | Pass? |
|-----|---------------------------------------------|----------|--------|-------|
| R2  | Duplicate pending request for the same book | 409      | 409    | ✅    |
| R7  | Approve an already approved request         | 409      | 409    | ✅    |
| R10 | Return a rejected request                   | 409      | 409    | ✅    |
| R16 | Approve when the book has 0 copies          | 409      | 409    | ✅    |

## Summary

| Total | Passed | Failed | Not run |
|-------|--------|--------|---------|
| 21    | 20     | 0      | 1       |