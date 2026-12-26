import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Quote, MapPin, Sparkles } from 'lucide-react';
import { useCatering } from '../context/CateringContext';

export default function TestimonialsPage() {
  const { testimonials } = useCatering();

  const galleryPhotos = [
    {
      title: 'Resepsi & Jamuan Prasmanan',
      venue: 'Gedung Wanita Surabaya',
      dateLabel: '4 Februari 2024',
      image: '/dokumentasi/1_2024_4FEB_GEDUNGWANITA.jpg',
    },
    {
      title: 'Setup Buffet & Dekorasi Area FnB',
      venue: 'Asrama Haji Surabaya',
      dateLabel: '18 Februari 2024',
      image: '/dokumentasi/1_2024_18FEB_ASRAMAHAJI.jpg',
    },
    {
      title: 'Layanan Katering Resepsi Gedung',
      venue: 'Convention Hall Surabaya',
      dateLabel: '26 Januari 2024',
      image: '/dokumentasi/1_2024_26JAN_CONVENTION%20HALL.jpg',
    },
    {
      title: 'Jamuan Pernikahan & Stall Joglo',
      venue: 'Masjid UNAIR Surabaya',
      dateLabel: '7 Januari 2024',
      image: '/dokumentasi/1_2024_7%20JAN_MASJID%20UNAIR.jpg',
    },
    {
      title: 'Penataan Prasmanan Ballroom',
      venue: 'Hotel Evolia Surabaya',
      dateLabel: '18 Februari 2024',
      image: '/dokumentasi/1_2024_18FEB_HOTELEVOLIA.jpg',
    },
    {
      title: 'Acara Resepsi & Keluarga',
      venue: 'Gedung Wijaya Kusuma Surabaya',
      dateLabel: '22 Desember 2024',
      image: '/dokumentasi/1_2024_22%20DES_WIJAYA%20KUSUMA.jpg',
    },
    {
      title: 'Jamuan Prasmanan Eksklusif',
      venue: 'Resto Dito Surabaya',
      dateLabel: '10 Januari 2024',
      image: '/dokumentasi/1_2024_10%20JAN_RESTODITO.jpg',
    },
    {
      title: 'Dekorasi Meja & Hidangan Utama',
      venue: 'History Surabaya',
      dateLabel: '29 Desember 2024',
      image: '/dokumentasi/1_2024_29%20DES_HISTORY%20SURABAYA.jpg',
    },
    {
      title: 'Pelayanan Katering Acara',
      venue: 'Perum De Nayla',
      dateLabel: '27 Januari 2024',
      image: '/dokumentasi/1_2024_27JAN_PERUM%20DE%20NAYLA.jpg',
    },
    {
      title: 'Jamuan Keluarga & Tamu',
      venue: 'Podo Joyo Surabaya',
      dateLabel: '16 Desember 2024',
      image: '/dokumentasi/1_2024_16%20DES_PODO%20JOYO.jpg',
    },
    {
      title: 'Layanan Prasmanan Surabaya',
      venue: 'Simo Rukun Surabaya',
      dateLabel: '4 Februari 2024',
      image: '/dokumentasi/1_2024_4FEB_SIMORUKUN.jpg',
    },
    {
      title: 'Setup Meja Buffet Surabaya',
      venue: 'Wikus Surabaya',
      dateLabel: '3 Maret 2024',
      image: '/dokumentasi/1_2024_3%20MAR_WIKUS.jpg',
    },
  ];

  return (
    <div className="py-12 bg-surface-container-low min-h-screen space-y-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary">
            Testimoni Pengantin & Galeri Dokumentasi Resepsi
          </h1>
          <p className="text-sm sm:text-base text-slate-muted">
            Kisah bahagia dan ulasan autentik dari ratusan pasangan yang mempercayakan jamuan pernikahan mereka kepada Reza Catering Surabaya.
          </p>
        </div>

        {/* TESTIMONIALS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-slate-border rounded-xl p-8 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-6 relative"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-1 text-gold-accent">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>

                <Quote className="w-8 h-8 text-gold-dark/30" />

                <p className="text-sm text-slate-muted italic leading-relaxed">
                  "{t.quote}"
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                <img
                  src={t.avatar}
                  alt={t.couple}
                  className="w-12 h-12 rounded-full object-cover border-2 border-gold-dark/30"
                />
                <div>
                  <h4 className="font-serif font-bold text-primary text-base">
                    {t.couple}
                  </h4>
                  <p className="text-[11px] text-slate-muted flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-gold-dark" />
                    <span>{t.venue}</span>
                  </p>
                  <p className="text-[10px] text-gold-dark font-medium">
                    {t.date} • {t.guests}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* GALLERY DOKUMENTASI RESEPSI */}
        <div className="space-y-6 pt-8">
          <div className="border-b border-slate-border pb-3">
            <h2 className="font-serif text-2xl font-bold text-primary">
              Dokumentasi Penataan Meja & Pondokan di Gedung
            </h2>
            <p className="text-xs text-slate-muted mt-1">
              Foto dokumentasi riil tanpa filter berlebih dari berbagai gedung resepsi di Surabaya & Sidoarjo
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {galleryPhotos.map((item, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group"
              >
                <div className="h-52 overflow-hidden relative">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-3">
                    <span className="text-white text-xs font-serif font-semibold">{item.venue}</span>
                  </div>
                </div>
                <div className="p-4 space-y-1">
                  <h4 className="font-serif text-sm font-bold text-primary">{item.title}</h4>
                  <p className="text-[11px] text-slate-muted leading-relaxed">
                    {item.venue} • {item.dateLabel}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA TO RECOMMENDATION */}
        <div className="p-8 rounded-xl bg-primary text-white text-center space-y-4">
          <h3 className="font-serif text-2xl sm:text-3xl font-bold">
            Ingin Sajian Resepsi Anda Dipuji Keluarga dan Tamu Undangan?
          </h3>
          <p className="text-xs sm:text-sm text-on-primary-container max-w-xl mx-auto">
            Gunakan sistem rekomendasi cerdas kami untuk menentukan kombinasi menu prasmanan dan stall joglo yang tepat sesuai anggaran Anda.
          </p>
          <div className="pt-2">
            <Link
              to="/recommendation"
              className="inline-flex items-center gap-2 bg-gold hover:bg-gold-dark text-navy-dark font-semibold text-sm px-6 py-3 rounded transition-all"
            >
              <Sparkles className="w-4 h-4 text-navy-dark" />
              <span>Mulai Hitung Rekomendasi Pintar</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
