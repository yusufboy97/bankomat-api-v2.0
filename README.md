# Bankomat API — Version 2.0 (H2 ma'lumotlar bazasi)

Spring Boot REST API + Spring Data JPA + H2.

| Ma'lumot | Qayerda |
|---|---|
| Mijozlar | `bankdb.mv.db` → `CLIENTS` jadvali |
| Tranzaksiyalar tarixi | `bankdb.mv.db` → `TRANSACTIONS` jadvali |
| Boshlang'ich mijozlar | `Clients_Info.json` (faqat baza bo'sh bo'lsa, `DataLoader` ko'chiradi) |

## Ishga tushirish

IntelliJ'da `BankomatApiApplication` → ▶

- Swagger: http://localhost:8080/swagger-ui/index.html
- H2 Console: http://localhost:8080/h2-console
  - JDBC URL: `jdbc:h2:file:./bankdb;AUTO_SERVER=TRUE`
  - User: `sa`, Password: bo'sh
- Frontend: http://localhost:8080

## Endpointlar

| Usul | Manzil | Vazifasi |
|---|---|---|
| GET | `/api/atm/{karta}/balans` | balans |
| GET | `/api/atm/{karta}/tarix` | tarix (eng yangisi birinchi) |
| POST | `/api/atm/yechish` | pul yechish (1% komissiya, kunlik limit) |
| POST | `/api/atm/toldirish` | pul qo'yish |
| POST | `/api/atm/otkazma` | kartadan kartaga |
| PATCH | `/api/atm/pin` | PIN almashtirish |
| PATCH | `/api/atm/sms` | SMS yoqish/o'chirish |
| PATCH | `/api/atm/limit` | kunlik limit |

## Arxitektura

```
AtmController → Service'lar → ClientRepository      (JpaRepository) ─┐
                            → TarixService                            ├→ H2 (bankdb)
                                → TransactionRepository (JpaRepository) ┘
```

## Version 1.0 dan farqi

- `@Entity`, `JpaRepository`: SQL'ni Spring o'zi yozadi
- `save` faqat **bitta qatorni** yangilaydi
- `@Transactional` (o'tkazmada): xato bo'lsa hammasi ortga qaytadi
- karta raqami bazada `UNIQUE`
