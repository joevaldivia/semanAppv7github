import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BancoTareasListComponent } from './banco-tareas-list.component';

describe('BancoTareasListComponent', () => {
  let component: BancoTareasListComponent;
  let fixture: ComponentFixture<BancoTareasListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BancoTareasListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BancoTareasListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
