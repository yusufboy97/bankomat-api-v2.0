package org.example.bankomat_api.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.persistence.*;

@Entity
@Table(name = "transactions")
@JsonInclude(JsonInclude.Include.NON_NULL)
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)   // id'ni baza o'zi beradi: 1, 2, 3...
    private Long id;

    @JsonIgnore                                           // javobda ko'rsatmaymiz: mijoz kartasini biladi
    private String karta;                                 // kimning yozuvi

    private String sana;
    private String tur;
    private long summa;
    private long komissiya;
    private long balansKeyin;
    private String sender;
    private String receiver;

    protected Transaction() {
        // JPA uchun
    }

    public Transaction(String karta, String sana, String tur, long summa, long komissiya,
                       long balansKeyin, String sender, String receiver) {
        this.karta = karta;
        this.sana = sana;
        this.tur = tur;
        this.summa = summa;
        this.komissiya = komissiya;
        this.balansKeyin = balansKeyin;
        this.sender = sender;
        this.receiver = receiver;
    }

    public Long getId() { return id; }
    public String getKarta() { return karta; }
    public String getSana() { return sana; }
    public String getTur() { return tur; }
    public long getSumma() { return summa; }
    public long getKomissiya() { return komissiya; }
    public long getBalansKeyin() { return balansKeyin; }
    public String getSender() { return sender; }
    public String getReceiver() { return receiver; }
}