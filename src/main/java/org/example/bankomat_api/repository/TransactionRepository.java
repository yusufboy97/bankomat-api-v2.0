package org.example.bankomat_api.repository;

import org.example.bankomat_api.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findByKartaOrderByIdDesc(String karta);
}