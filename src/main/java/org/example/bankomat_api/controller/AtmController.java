package org.example.bankomat_api.controller;

import org.example.bankomat_api.dto.*;
import org.example.bankomat_api.model.Client;
import org.example.bankomat_api.model.Transaction;
import org.example.bankomat_api.repository.ClientRepository;
import org.example.bankomat_api.repository.TransactionRepository;
import org.example.bankomat_api.service.OtkazmaService;
import org.example.bankomat_api.service.PulQoshishService;
import org.example.bankomat_api.service.PulyechishService;
import org.example.bankomat_api.service.SozlamaService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController                                  // bu klass API ekanini bildiradi
@RequestMapping("/api/atm")    //http://localhost:8080/swagger-ui/index.html
// hamma manzillar shu bilan boshlanadi
public class AtmController {

    private final ClientRepository repo;
    private final PulyechishService pulYechish;
    private final PulQoshishService pulQoshish;
    private final OtkazmaService otkazmaService;
    private final TransactionRepository tarixRepo;
    private final SozlamaService sozlama;

    // DI: Spring bu yerga tayyor ClientRepository'ni o'zi beradi
    public AtmController(ClientRepository repo, PulyechishService pulYechish, PulQoshishService pulQoshish, OtkazmaService otkazmaService, TransactionRepository tarixRepo, SozlamaService sozlama) {
        this.repo = repo;
        this.pulYechish = pulYechish;
        this.pulQoshish = pulQoshish;
        this.otkazmaService = otkazmaService;
        this.tarixRepo = tarixRepo;
        this.sozlama = sozlama;
    }

    @GetMapping("/{karta}/balans")            // GET so'rov uchun
    public Map<String, Object> balans(@PathVariable String karta) {
        Optional<Client> topildi = repo.findByCardNumber(karta);

        if (topildi.isEmpty()) {
            return Map.of("xato", "Karta topilmadi");
        }

        Client c = topildi.get();
        return Map.of(
                "ism", c.getName(),
                "balans", c.getAmount() / 100
        );
    }

    @PostMapping("/yechish")
    public Map<String, Object> yechish(@RequestBody YechishSorov s) {

        Client c = pulYechish.yechish(s.karta, s.pin, s.summa);
        return Map.of("xabar", "Pul yechildi",
                "yechildi", s.summa,
                "qoldiq", c.getAmount() / 100);

    }

    @PostMapping("/toldirish")
    public Map<String, Object> toldirish(@RequestBody ToldirishSorov s) {

        Client a = pulQoshish.toldirish(s.karta(), s.pin(), s.summa());
        return Map.of("xabar", "Pul to'ldirildi",
                "toldirildi", s.summa(),
                "qoldiq", a.getAmount() / 100);

    }

    @PostMapping("/otkazma")
    public Map<String, Object> otkazma(@RequestBody OtkazmaSorov s) {
        Client c = otkazmaService.otkazma(s.karta(), s.pin(), s.receiverCard(), s.summaSom());


        return Map.of("xabar", "Pul muvaffaqiyatli otkazildi",
                "otkazildi", s.summaSom(),
                "qoldiq", c.getAmount() / 100);
    }

    @GetMapping("/{karta}/tarix")
    public List<Transaction> tarix(@PathVariable String karta) {
        repo.findByCardNumber(karta).orElseThrow(() -> new IllegalArgumentException("Karta topilmadi"));
        return tarixRepo.findByKartaOrderByIdDesc(karta);
    }
    @PatchMapping("/pin")
    public Map<String, Object> pin(@RequestBody PinSorov s){
        sozlama.pinOzgartirish(s.karta(), s.eskiPin(), s.yangiPin());
        return Map.of("xabar", "PIN muvaffaqiyatli o'zgartirildi");
    }
    @PatchMapping("/sms")
    public Map<String, Object> sms(@RequestBody SmsSorov s){
        sozlama.smsOzgartirish(s.karta(),s.pin(), s.yoqilgan());
        String holat = s.yoqilgan() ? "yoqildi": "o'chirildi";
        return Map.of("xabar", "SMS habarnoma"+ holat);
    }
    @PatchMapping("/limit")
    public Map<String, Object> limit(@RequestBody LimitSorov s){
        sozlama.limitOzgartirish(s.karta(),s.pin(), s.yangiLimit());
        return Map.of("xabar", "Limit o'zgartirildi");
    }

}