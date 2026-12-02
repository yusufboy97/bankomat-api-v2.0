package org.example.bankomat_api.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;
@Entity
@Table(name = "clients")
public class Client {

    @Id
    private String id;
    private String name;
    private String pin;

    @Column(unique = true)
    private String cardNumber;
    private long amount;
    private boolean status;
    private boolean sms;
    private int kunlikLimit = 5000000 * 100;
    private int bugunYechilgan = 0;
    private int jamiKomissiya = 0;
    private String oxirgiKun = String.valueOf(LocalDate.now());

    protected Client(){
        // JPA uchun bosh konstruktr
    }


    public void kunniTekshir() {                     // ← 3. metod
        String bugun = String.valueOf(LocalDate.now());
        if (oxirgiKun == null || !oxirgiKun.equals(bugun)) {
            bugunYechilgan = 0;
            oxirgiKun = bugun;
        }
    }

    public String getOxirgiKun() {
        return oxirgiKun;
    }

    public void setOxirgiKun(String oxirgiKun) {
        this.oxirgiKun = oxirgiKun;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public void setKunlikLimit(int kunlikLimit) {
        this.kunlikLimit = kunlikLimit;
    }

    public void setBugunYechilgan(int bugunYechilgan) {
        this.bugunYechilgan = bugunYechilgan;
    }

    public int getKunlikLimit() {
        return kunlikLimit;
    }

    public int getBugunYechilgan() {
        return bugunYechilgan;
    }

    public void setJamiKomissiya(int jamiKomissiya) {
        this.jamiKomissiya = jamiKomissiya;
    }

    public int getJamiKomissiya() {
        return jamiKomissiya;
    }

    public Client(String id, String name, String pin, String cardNumber, long amount, boolean status, boolean sms, int kunlikLimit, int bugunYechilgan) {
        this.id = id;
        this.name = name;
        this.pin = pin;
        this.cardNumber = cardNumber;
        this.amount = amount;
        this.status = status;
        this.sms = sms;
        this.kunlikLimit = kunlikLimit;
        this.bugunYechilgan = bugunYechilgan;

    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPin() {
        return pin;
    }

    public void setPin(String pin) {
        this.pin = pin;
    }

    public String getCardNumber() {
        return cardNumber;
    }

    public void setCardNumber(String cardNumber) {
        this.cardNumber = cardNumber;
    }

    public long getAmount() {
        return amount;
    }

    public void setAmount(long amount) {
        this.amount = amount;
    }

    public boolean isStatus() {
        return status;
    }

    public void setStatus(boolean status) {
        this.status = status;
    }

    public boolean isSms() {
        return sms;
    }

    public void setSms(boolean sms) {
        this.sms = sms;
    }


}
