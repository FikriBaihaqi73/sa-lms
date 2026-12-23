export interface ExaminationType {
	id: string;
	name: string;
	description: string | null;
	created_at: string;
	updated_at: string;
}
export interface ExaminationTypePage {
	data: ExaminationType[];
	meta: {
		currentPage: number;
		totalPages: number;
		totalData: number;
		perPage: number;
	};
}
