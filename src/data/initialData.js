/**
 * Initial empty template for HAKA AUTO Reimbursement Attachment Studio
 * Multi-page architecture with rich-text formatting and custom branch/unit subtitle
 */

export const SAMPLE_DATA = {
  // Document Header Metadata (Shared across all pages)
  requesterName: "",
  department: "",
  eventName: "",
  eventDate: "",
  docTitle: "LAMPIRAN",
  category: "HEAD OFFICE",
  docSubtitle: "(NAMA CABANG/DEPARTEMEN) - PT BUMI HIJAU MOTOR",
  photoFit: "contain",
  photoMaxHeight: 280, // px
  reimbursementForm: { enabled: false, images: [] },

  // Pages array (Multi-page support)
  pages: [
    {
      id: "page-1",
      title: "Halaman 1",
      layoutGrid: "layout-3cols", // 'layout-3cols' | 'layout-2plus1' | 'layout-1col'
      header: {
        requesterName: "",
        department: "",
        eventName: "",
        eventDate: "",
        docTitle: "LAMPIRAN",
        category: "HEAD OFFICE",
        docSubtitle: "(NAMA CABANG/DEPARTEMEN) - PT BUMI HIJAU MOTOR"
      },
      sections: [
        {
          id: "sec-struk",
          badge: "BUKTI 1",
          badgeLabel: "STRUK / NOTA",
          badgeType: "receipt",
          title: "Bukti Struk / Pembayaran",
          fontFamily: "Arial, sans-serif",
          fontSize: "7.5pt",
          notesHtml: "",
          photos: []
        },
        {
          id: "sec-kegiatan",
          badge: "BUKTI 2",
          badgeLabel: "KEGIATAN",
          badgeType: "activity",
          title: "Bukti Kegiatan & Peserta",
          fontFamily: "Arial, sans-serif",
          fontSize: "7.5pt",
          notesHtml: "",
          photos: []
        },
        {
          id: "sec-barang",
          badge: "BUKTI 3",
          badgeLabel: "BARANG / OTHERS",
          badgeType: "goods",
          title: "Bukti Barang / Konsumsi / Lainnya",
          fontFamily: "Arial, sans-serif",
          fontSize: "7.5pt",
          notesHtml: "",
          photos: []
        }
      ]
    }
  ]
};
