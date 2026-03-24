import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateHorasHombreComponent } from './create-horas-hombre.component';

describe('CreateHorasHombreComponent', () => {
  let component: CreateHorasHombreComponent;
  let fixture: ComponentFixture<CreateHorasHombreComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateHorasHombreComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreateHorasHombreComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
