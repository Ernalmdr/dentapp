"use client";

import { useState } from "react";
import { Contrast, ImageIcon, Maximize2, Minus, Plus, X, type LucideIcon } from "lucide-react";
import { ImageViewport, type ImageView } from "@/components/images/ImageViewport";
import { useModal } from "@/components/modals/ModalContext";
import XrayFindings, { XrayBoxes } from "@/components/oral/XrayFindings";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import LoadState from "@/components/ui/LoadState";
import { toTrDate } from "@/lib/account-client";
import { useXrayAnalysis } from "@/lib/ai-client";
import type { PatientImage } from "@/lib/images";
import { useImages } from "@/lib/images-client";
import { cn } from "@/lib/utils";

const ZOOM = { min: 1, max: 5, step: 0.5 };
const START_VIEW: ImageView = { zoom: ZOOM.min, pan: { x: 0, y: 0 }, contrast: 100, brightness: 100, inverted: false };
const NO_MARKS: never[] = [];

interface FilmPanelProps {
  patientId: string;
  /** The film to open first; the newest one when not given. */
  imageId?: string;
  /** The tooth selected on the chart, which an approved finding is recorded for. */
  selectedTooth: number | null;
  onToothSelect: (tooth: number) => void;
  /** An approval changed the tooth chart. */
  onCharted: () => void;
  onClose: () => void;
}

/** A patient's films beside the tooth chart. The film stays in view while the chart and the forms scroll. */
export default function FilmPanel({ patientId, imageId, onClose, ...tooth }: FilmPanelProps) {
  const { images, status } = useImages({ patientId });
  const [pickedId, setPickedId] = useState(imageId);
  const image = images.find((i) => i.id === pickedId) ?? images[0];

  if (!image) {
    return (
      <section className="min-w-0 rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-serif text-lg text-text-primary">Röntgen</h2>
          <IconButton icon={X} label="Röntgeni Kapat" onClick={onClose} />
        </div>
        <LoadState {...status} title="Görüntüler Yüklenemedi" size="row">
          <EmptyState
            icon={ImageIcon}
            message="Henüz Görüntü Yüklenmemiş"
            subMessage="Yüklenen filmler burada, diş şemasının yanında açılır."
            action={{ label: "Görüntü Yükle", href: `/hastalar/${patientId}/not-goruntu` }}
          />
        </LoadState>
      </section>
    );
  }
  return <Film key={image.id} image={image} images={images} onPick={setPickedId} onClose={onClose} {...tooth} />;
}

interface FilmProps extends Pick<FilmPanelProps, "selectedTooth" | "onToothSelect" | "onCharted" | "onClose"> {
  image: PatientImage;
  images: PatientImage[];
  onPick: (id: string) => void;
}

function Film({ image, images, onPick, selectedTooth, onToothSelect, onCharted, onClose }: FilmProps) {
  const { openLightbox } = useModal();
  const [view, setView] = useState(START_VIEW);
  const [findingId, setFindingId] = useState<string | null>(null);
  const xray = useXrayAnalysis(image.id);
  const findings = xray.analysis?.findings ?? [];

  const zoomBy = (step: number) =>
    setView((v) => {
      const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, v.zoom + step));
      // The point in the middle stays there; the whole film is centred again.
      const ratio = zoom === ZOOM.min ? 0 : zoom / v.zoom;
      return { ...v, zoom, pan: { x: v.pan.x * ratio, y: v.pan.y * ratio } };
    });

  const selectFinding = (id: string | null) => {
    setFindingId(id);
    const tooth = findings.find((f) => f.id === id)?.tooth;
    if (tooth) onToothSelect(tooth);
  };

  return (
    // On narrow screens the film and the findings are rows of the page, so that only the film sticks.
    // On wide ones both stay beside the chart, and a long list scrolls under the film.
    <div className="contents lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100vh-6rem)] lg:min-w-0 lg:flex-col lg:gap-4">
      <section className="sticky top-18 z-20 min-w-0 rounded-2xl border border-neutral-border bg-neutral-surface p-3 shadow-xs lg:static lg:shrink-0 lg:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <FilterSelect
            label="Film"
            value={image.id}
            options={images.map((i) => ({ value: i.id, label: `${i.type}, ${toTrDate(i.takenAt)}` }))}
            onChange={onPick}
            className="mr-auto min-w-0 max-sm:w-full"
          />
          <IconButton icon={Minus} label="Uzaklaştır" disabled={view.zoom === ZOOM.min} onClick={() => zoomBy(-ZOOM.step)} />
          <IconButton icon={Plus} label="Yakınlaştır" disabled={view.zoom === ZOOM.max} onClick={() => zoomBy(ZOOM.step)} />
          <IconButton icon={Contrast} label="Negatif" pressed={view.inverted} onClick={() => setView((v) => ({ ...v, inverted: !v.inverted }))} />
          <IconButton
            icon={Maximize2}
            label="Tam Ekran, Çizim ve Ölçüm"
            onClick={() =>
              openLightbox({
                imageSrc: image.src,
                title: `${image.patientName} - ${image.type}`,
                patientName: image.patientName,
                date: toTrDate(image.takenAt),
                type: image.type,
              })
            }
          />
          <IconButton icon={X} label="Röntgeni Kapat" onClick={onClose} />
        </div>
        <div className="flex h-[26vh] overflow-hidden rounded-xl bg-black md:h-[36vh] lg:h-[40vh]">
          <ImageViewport
            src={image.src}
            alt={`${image.type} ${toTrDate(image.takenAt)}`}
            view={view}
            onPan={(pan) => setView((v) => ({ ...v, pan }))}
            tool="pan"
            marks={NO_MARKS}
            onAddMark={() => {}}
            mmPerPixel={null}
          >
            <XrayBoxes findings={findings} selectedId={findingId} onSelect={selectFinding} />
          </ImageViewport>
        </div>
      </section>
      <XrayFindings
        image={image}
        xray={xray}
        selectedId={findingId}
        onSelect={selectFinding}
        selectedTooth={selectedTooth}
        onCharted={onCharted}
      />
    </div>
  );
}

interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
}

function IconButton({ icon: Icon, label, onClick, pressed, disabled }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-lg border border-neutral-border p-2 shadow-2xs disabled:cursor-not-allowed disabled:opacity-40",
        pressed ? "bg-green-800 text-white dark:bg-green-400" : "bg-neutral-soft text-text-body hover:text-text-primary",
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
