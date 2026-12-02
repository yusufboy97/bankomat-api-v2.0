package org.example.bankomat_api.service;

import org.example.bankomat_api.model.Transaction;
import org.example.bankomat_api.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class TarixService {

    private final TransactionRepository repo;

    public TarixService(TransactionRepository repo) {
        this.repo = repo;
    }

    public void qoshish(String karta, String tur, long summa, long komissiya,
                        long balansKeyin, String sender, String receiver) {
        String sana = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm"));
        repo.save(new Transaction(karta, sana, tur, summa, komissiya, balansKeyin, sender, receiver));
    }
}