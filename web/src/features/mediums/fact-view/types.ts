export type FactDetail = {
  label: string;
  title: string;
  text: string;
  marker: string;
};

export type FactViewData = {
  title: string;
  eyebrow: string;
  description: string;
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
    caption: string;
    credit: string;
    creditUrl: string;
    license: string;
    licenseUrl: string;
  };
  source: { label: string; url: string };
  details: [FactDetail, ...FactDetail[]];
};
