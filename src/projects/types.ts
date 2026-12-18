export interface Screenshot {
  file: string;
  alt: string;
}

export interface Project {
  id: string;
  name: string;
  website: string;
  github?: string;
  category: string;
  subtitle: string;
  synopsis: string;
  whyItExists: string;
  features: string[];
  artwork: string;
  screenshots: Screenshot[];
}
